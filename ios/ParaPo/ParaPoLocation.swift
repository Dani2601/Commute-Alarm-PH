import AVFoundation
import AudioToolbox
import CoreLocation
import React
import UIKit
import UserNotifications

private struct Trip: Decodable {
  struct Place: Decodable { let latitude, longitude: Double }
  struct Alarm: Decodable {
    let radius: Int
    let sound: String?
    let vibration: Bool
    let `repeat`: Bool
  }
  let place: Place
  let alarm: Alarm
  let filipino: Bool
}

// A picker lookup must never change the active trip manager or its permissions.
private final class MapLookup: NSObject, CLLocationManagerDelegate {
  private let manager = CLLocationManager()
  private var completion: RCTPromiseResolveBlock?

  func request(_ resolve: @escaping RCTPromiseResolveBlock) {
    completion = resolve
    manager.delegate = self
    manager.desiredAccuracy = kCLLocationAccuracyBest
    manager.requestLocation()
  }

  func finish(_ value: Any? = nil) {
    manager.delegate = nil
    manager.stopUpdatingLocation()
    completion?(value)
    completion = nil
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { finish() }
  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard let fix = locations.last else { return finish() }
    finish(["latitude": fix.coordinate.latitude, "longitude": fix.coordinate.longitude,
            "accuracy": fix.horizontalAccuracy, "timestamp": fix.timestamp.timeIntervalSince1970 * 1000])
  }
}

@objc(ParaPoLocation)
final class ParaPoLocation: RCTEventEmitter, CLLocationManagerDelegate {
  private var manager: CLLocationManager?
  private var session: String?
  private var trip: Trip?
  private var requestingPermission = false
  private var tracking = false
  private var sampling = TripSampling()
  private var last = Date.distantPast
  private let defaults = UserDefaults.standard
  private let center = UNUserNotificationCenter.current()

  override static func requiresMainQueueSetup() -> Bool { true }
  override func supportedEvents() -> [String]! { ["ParaPoFix"] }

  private var previewPlayer: AVAudioPlayer?
  @objc func previewSound(_ sound: String) {
    DispatchQueue.main.async {
      self.previewPlayer?.stop()
      if sound == "default" {
        AudioServicesPlaySystemSound(1007)
      } else if ["chime", "pulse"].contains(sound),
                let url = Bundle.main.url(forResource: sound, withExtension: "wav") {
        self.previewPlayer = try? AVAudioPlayer(contentsOf: url)
        self.previewPlayer?.play()
      }
    }
  }

  @objc func readiness(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
    center.getNotificationSettings { settings in
      let enabled = CLLocationManager.locationServicesEnabled()
      DispatchQueue.main.async {
        let device = UIDevice.current
        let previous = device.isBatteryMonitoringEnabled
        device.isBatteryMonitoringEnabled = true
        let level = device.batteryLevel
        device.isBatteryMonitoringEnabled = previous
        let check = CLLocationManager()
        let granted = [.authorizedAlways, .authorizedWhenInUse].contains(check.authorizationStatus)
        resolve(["gps": enabled, "precise": granted && check.accuracyAuthorization == .fullAccuracy,
                 "notifications": settings.authorizationStatus == .authorized && settings.alertSetting == .enabled,
                 "battery": Int((level * 100).rounded()), "running": self.tracking])
      }
    }
  }

  private var lookup: MapLookup?

  @objc func locateOnce(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      self.lookup?.finish()
      self.lookup = MapLookup()
      self.lookup?.request(resolve)
    }
  }

  @objc func cancelLookup() {
    DispatchQueue.main.async {
      self.lookup?.finish()
      self.lookup = nil
    }
  }

  @objc func recovery(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      resolve(["config": self.defaults.string(forKey: "tripConfig") ?? "",
               "arrived": self.defaults.bool(forKey: "tripArrived"), "running": self.tracking])
    }
  }

  @objc func clear() {
    DispatchQueue.main.async {
      self.reset()
      self.defaults.removeObject(forKey: "tripConfig")
      self.defaults.removeObject(forKey: "tripArrived")
      let ids = ["arrival", "closer-repeat"]
      self.center.removePendingNotificationRequests(withIdentifiers: ids)
      self.center.removeDeliveredNotifications(withIdentifiers: ids)
    }
  }

  @objc func start(_ token: String, config: String) {
    DispatchQueue.main.async {
      self.reset()
      self.session = token
      guard let trip = try? JSONDecoder().decode(Trip.self, from: Data(config.utf8)) else {
        return self.emit("unavailable")
      }
      self.trip = trip
      self.defaults.set(config, forKey: "tripConfig")
      self.defaults.set(false, forKey: "tripArrived")
      let manager = CLLocationManager()
      self.manager = manager
      manager.desiredAccuracy = kCLLocationAccuracyBest
      manager.pausesLocationUpdatesAutomatically = false
      manager.allowsBackgroundLocationUpdates = true
      manager.showsBackgroundLocationIndicator = true
      manager.activityType = .automotiveNavigation
      UIDevice.current.isBatteryMonitoringEnabled = true
      NotificationCenter.default.addObserver(self, selector: #selector(self.resume),
        name: UIApplication.didBecomeActiveNotification, object: nil)
      self.center.requestAuthorization(options: [.alert, .sound]) { _, _ in
        DispatchQueue.main.async {
          guard self.manager === manager else { return }
          manager.delegate = self
          self.resume()
        }
      }
    }
  }

  @objc func stop(_ token: String) {
    DispatchQueue.main.async {
      if self.session == token { self.reset() }
    }
  }

  private func reset() {
    NotificationCenter.default.removeObserver(self)
    manager?.stopUpdatingLocation()
    manager?.delegate = nil
    if manager != nil { UIDevice.current.isBatteryMonitoringEnabled = false }
    manager = nil
    session = nil
    trip = nil
    sampling = TripSampling()
    last = .distantPast
    tracking = false
    requestingPermission = false
  }

  override func invalidate() {
    DispatchQueue.main.async { self.reset() }
    super.invalidate()
  }

  private func emit(_ status: String, fix: CLLocation? = nil, low: Bool = false) {
    guard let session else { return }
    var event: [String: Any] = ["session": session, "status": status]
    if let fix {
      event["latitude"] = fix.coordinate.latitude
      event["longitude"] = fix.coordinate.longitude
      event["accuracy"] = fix.horizontalAccuracy
      #if DEBUG
      if fix.speed >= 0 { event["speed"] = fix.speed }
      #endif
      event["timestamp"] = fix.timestamp.timeIntervalSince1970 * 1000
      event["lowBattery"] = low
    }
    sendEvent(withName: "ParaPoFix", body: event)
  }

  private func fail(_ status: String) {
    manager?.stopUpdatingLocation()
    tracking = false
    emit(status)
  }

  @objc private func resume() {
    guard let manager, manager.delegate != nil, UIApplication.shared.applicationState == .active else { return }
    center.getNotificationSettings { settings in
      let enabled = CLLocationManager.locationServicesEnabled()
      DispatchQueue.main.async {
        guard self.manager === manager, UIApplication.shared.applicationState == .active else { return }
        guard settings.authorizationStatus == .authorized, settings.alertSetting == .enabled else { return self.fail("notifications") }
        guard enabled else { return self.fail("disabled") }
        switch manager.authorizationStatus {
        case .notDetermined:
          guard !self.requestingPermission else { return }
          self.requestingPermission = true
          manager.requestWhenInUseAuthorization()
        case .restricted: self.fail("restricted")
        case .denied: self.fail("denied")
        case .authorizedAlways, .authorizedWhenInUse:
          guard manager.accuracyAuthorization == .fullAccuracy else { return self.fail("approximate") }
          if !self.tracking {
            self.tracking = true
            self.emit("waiting")
            manager.startUpdatingLocation()
          }
        @unknown default: self.fail("unavailable")
        }
      }
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    guard self.manager === manager else { return }
    if tracking {
      switch manager.authorizationStatus {
      case .denied: return fail("denied")
      case .restricted: return fail("restricted")
      case .authorizedAlways, .authorizedWhenInUse:
        if manager.accuracyAuthorization != .fullAccuracy { return fail("approximate") }
      default: return fail("unavailable")
      }
    }
    resume()
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    // Core Location can deliver several readings together after a screen lock.
    // An intermediate fix may be the only one inside a small alarm radius.
    let now = Date()
    for fix in locations {
      guard self.manager === manager, tracking, let trip else { return }
      let age = now.timeIntervalSince(fix.timestamp)
      guard fix.timestamp > last, age >= -1, age < 15 else { continue }
      last = fix.timestamp
      process(fix, for: trip, using: manager)
    }
  }

  private func process(_ fix: CLLocation, for trip: Trip, using manager: CLLocationManager) {
    let radius = Double(trip.alarm.radius)
    let valid = CLLocationCoordinate2DIsValid(fix.coordinate) && fix.horizontalAccuracy > 0 &&
      fix.horizontalAccuracy <= min(100, radius / 2)
    let rad = Double.pi / 180
    let lat = fix.coordinate.latitude * rad
    let dest = trip.place.latitude * rad
    let lon = (fix.coordinate.longitude - trip.place.longitude) * rad
    let a = pow(sin((lat - dest)/2), 2) + cos(lat) * cos(dest) * pow(sin(lon/2), 2)
    let gap = 12742017.6 * asin(sqrt(min(1, a))) - radius
    let battery = UIDevice.current.batteryLevel
    let low = (battery >= 0 && battery <= 0.2) || ProcessInfo.processInfo.isLowPowerModeEnabled
    guard valid, let spacing = sampling.displacement(gap: gap, accuracy: fix.horizontalAccuracy,
      time: fix.timestamp.timeIntervalSinceReferenceDate, speed: fix.speed, low: low) else {
      manager.desiredAccuracy = kCLLocationAccuracyBest
      manager.distanceFilter = kCLDistanceFilterNone
      return emit("weak")
    }
    if gap + fix.horizontalAccuracy <= 0 {
      defaults.set(true, forKey: "tripArrived")
      let content = UNMutableNotificationContent()
      content.title = "Para po!"
      content.body = trip.filipino
        ? "Nasa loob ka ng \(trip.alarm.radius) m mula sa babaan."
        : "Within \(trip.alarm.radius) m of your stop."
      if let sound = trip.alarm.sound, ["chime", "pulse"].contains(sound) {
        content.sound = UNNotificationSound(named: UNNotificationSoundName(rawValue: sound + ".wav"))
      } else {
        content.sound = .default
      }
      if trip.alarm.vibration && UIApplication.shared.applicationState == .active {
        UINotificationFeedbackGenerator().notificationOccurred(.success)
      }
      center.add(UNNotificationRequest(identifier: "arrival", content: content, trigger: nil))
      if trip.alarm.repeat {
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 30, repeats: false)
        center.add(UNNotificationRequest(identifier: "closer-repeat", content: content, trigger: trigger))
      }
      emit("arrived")
      reset()
      return
    }
    let accuracy = spacing == 0 ? kCLLocationAccuracyBest : kCLLocationAccuracyNearestTenMeters
    let filter = spacing == 0 ? kCLDistanceFilterNone : spacing
    if manager.desiredAccuracy != accuracy { manager.desiredAccuracy = accuracy }
    if manager.distanceFilter != filter { manager.distanceFilter = filter }
    emit("fix", fix: fix, low: low)
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    guard self.manager === manager else { return }
    if (error as? CLError)?.code == .denied { fail("denied") }
    else { emit("unavailable") }
  }
}
