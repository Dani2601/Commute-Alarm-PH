import CoreLocation
import React
import UIKit

@objc(ParaPoLocation)
final class ParaPoLocation: RCTEventEmitter, CLLocationManagerDelegate {
  private var manager: CLLocationManager?
  private var session: String?
  private var requestingPermission = false

  override static func requiresMainQueueSetup() -> Bool { true }
  override func supportedEvents() -> [String]! { ["ParaPoFix"] }

  @objc func start(_ token: String) {
    DispatchQueue.main.async {
      self.reset()
      self.session = token
      let manager = CLLocationManager()
      self.manager = manager
      manager.desiredAccuracy = kCLLocationAccuracyBest
      manager.distanceFilter = kCLDistanceFilterNone
      manager.pausesLocationUpdatesAutomatically = false
      manager.delegate = self
      NotificationCenter.default.addObserver(self, selector: #selector(self.suspend),
        name: UIApplication.didEnterBackgroundNotification, object: nil)
      NotificationCenter.default.addObserver(self, selector: #selector(self.resume),
        name: UIApplication.didBecomeActiveNotification, object: nil)
      self.resume()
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
    manager = nil
    session = nil
    requestingPermission = false
  }

  override func invalidate() {
    DispatchQueue.main.async { self.reset() }
    super.invalidate()
  }

  private func emit(_ status: String, fix: CLLocation? = nil) {
    guard let session, UIApplication.shared.applicationState == .active else { return }
    var event: [String: Any] = ["session": session, "status": status]
    if let fix {
      event["latitude"] = fix.coordinate.latitude
      event["longitude"] = fix.coordinate.longitude
      event["accuracy"] = fix.horizontalAccuracy
      event["timestamp"] = fix.timestamp.timeIntervalSince1970 * 1000
    }
    sendEvent(withName: "ParaPoFix", body: event)
  }

  @objc private func suspend() {
    manager?.stopUpdatingLocation()
  }

  @objc private func resume() {
    guard let manager, UIApplication.shared.applicationState == .active else { return }
    DispatchQueue.global(qos: .userInitiated).async {
      let enabled = CLLocationManager.locationServicesEnabled()
      DispatchQueue.main.async {
        guard self.manager === manager, UIApplication.shared.applicationState == .active else { return }
        manager.stopUpdatingLocation()
        guard enabled else { return self.emit("disabled") }
        switch manager.authorizationStatus {
        case .notDetermined:
          guard !self.requestingPermission else { return }
          self.requestingPermission = true
          manager.requestWhenInUseAuthorization()
        case .restricted:
          self.emit("restricted")
        case .denied:
          self.emit("denied")
        case .authorizedAlways, .authorizedWhenInUse:
          guard manager.accuracyAuthorization == .fullAccuracy else { return self.emit("approximate") }
          self.emit("waiting")
          manager.startUpdatingLocation()
        @unknown default:
          self.emit("unavailable")
        }
      }
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    if self.manager === manager { resume() }
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard self.manager === manager, let fix = locations.last else { return }
    emit("fix", fix: fix)
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    guard self.manager === manager else { return }
    if (error as? CLError)?.code == .denied { resume() }
    else { emit("unavailable") }
  }
}
