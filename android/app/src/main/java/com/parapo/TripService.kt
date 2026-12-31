package com.parapo

import android.Manifest
import android.app.*
import android.content.BroadcastReceiver
import android.content.IntentFilter
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.*
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import org.json.JSONObject
import kotlin.math.*

/** One user-started, visible trip. The React bridge is only a display subscriber. */
class TripService : Service(), LocationListener {
  companion object {
    private const val TRACK = 410
    private const val ARRIVAL = 411
    private const val TRACK_CHANNEL = "live"
    private val handler = Handler(Looper.getMainLooper())
    private var instance: TripService? = null
    var session: String? = null
    var send: ((WritableMap) -> Unit)? = null
    val running get() = instance?.active == true
    private var repeatAlert: Runnable? = null

    fun tone(context: Context, sound: String): android.net.Uri =
      if (sound == "chime" || sound == "pulse")
        android.net.Uri.parse("android.resource://${context.packageName}/raw/$sound")
      else android.provider.Settings.System.DEFAULT_NOTIFICATION_URI

    private fun channel(config: JSONObject): String {
      val alarm = config.getJSONObject("alarm")
      val base = if (alarm.getBoolean("vibration")) "arrival-vibrate" else "arrival"
      val sound = alarm.optString("sound")
      return if (sound == "chime" || sound == "pulse") "$base-$sound" else base
    }

    fun alertsEnabled(context: Context, config: String, create: Boolean = true): Boolean {
      val manager = context.getSystemService(NotificationManager::class.java) ?: return false
      if (!manager.areNotificationsEnabled()) return false
      if (Build.VERSION.SDK_INT >= 26) {
        val id = channel(JSONObject(config))
        if (!create) return (manager.getNotificationChannel(id)?.importance ?: 0) > 0
        val vibrate = id.startsWith("arrival-vibrate")
        val sound = JSONObject(config).getJSONObject("alarm").optString("sound", "default")
        val name = if (vibrate) "Arrival with vibration" else "Arrival"
        manager.createNotificationChannel(NotificationChannel(id, "$name · $sound", NotificationManager.IMPORTANCE_HIGH).apply {
          enableVibration(vibrate)
          setSound(tone(context, sound), android.media.AudioAttributes.Builder()
            .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION).build())
        })
        manager.createNotificationChannel(NotificationChannel(TRACK_CHANNEL, "Live trip", NotificationManager.IMPORTANCE_LOW))
        return manager.getNotificationChannel(id)?.importance != NotificationManager.IMPORTANCE_NONE
      }
      return true
    }

    fun refresh() { instance?.checkReady() }
    fun stop(context: Context, id: String) {
      if (session != id) return
      session = null
      send = null
      instance?.detach()
      context.stopService(Intent(context, TripService::class.java))
    }

    fun clear(context: Context) {
      session?.let { stop(context, it) }
      repeatAlert?.let { handler.removeCallbacks(it) }
      repeatAlert = null
      context.getSystemService(NotificationManager::class.java)?.cancel(ARRIVAL)
      context.getSharedPreferences("trip", 0).edit().clear().apply()
    }
  }

  private lateinit var config: JSONObject
  private val alarm get() = config.getJSONObject("alarm")
  private val place get() = config.getJSONObject("place")
  private val filipino get() = config.optBoolean("filipino")
  private val gps by lazy { getSystemService(LocationManager::class.java) }
  private var id = ""
  private var active = false
  private var lowBattery = false
  private var observingBattery = false
  private val batteryReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
      val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
      lowBattery = level >= 0 && scale > 0 && level * 5 <= scale
    }
  }
  private var sampling = TripSampling()
  private var interval = 0L
  private var lastElapsedNanos = 0L
  override fun onBind(intent: Intent?) = null

  @Suppress("DEPRECATION")
  private fun notification(arrival: Boolean): Notification {
    val channelId = if (arrival) channel(config) else TRACK_CHANNEL
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, channelId)
      else Notification.Builder(this)
    val launch = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val title = if (arrival) "Para po!" else if (filipino) "Aktibong biyahe" else "Live trip"
    val radius = alarm.getInt("radius")
    val body = if (arrival) {
      if (filipino) "Nasa loob ka ng $radius m mula sa babaan." else "Within $radius m of your stop."
    } else if (filipino) "I-tap para buksan ang biyahe." else "Tap to manage tracking."
    if (arrival && Build.VERSION.SDK_INT < 26) {
      builder.setSound(tone(this, alarm.optString("sound"))).setDefaults(
        (if (alarm.getBoolean("vibration")) Notification.DEFAULT_VIBRATE else 0))
        .setPriority(Notification.PRIORITY_HIGH)
    }
    return builder.setSmallIcon(android.R.drawable.ic_menu_mylocation)
      .setContentTitle(title).setContentText(body).setContentIntent(launch)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setOngoing(!arrival).setAutoCancel(arrival).build()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val raw = intent?.getStringExtra("config") ?: return START_NOT_STICKY
    detach()
    id = intent.getStringExtra("session") ?: ""
    config = JSONObject(raw)
    try {
      startForeground(TRACK, notification(false))
      if (id != session) {
        stopSelf(startId)
        return START_NOT_STICKY
      }
      instance = this
      active = true
      lastElapsedNanos = 0
      getSharedPreferences("trip", 0).edit().putString("config", raw).putBoolean("arrived", false).apply()
      if (checkReady()) {
        // Use the same level as the system battery indicator, without polling on every fix.
        registerReceiver(batteryReceiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED))?.let {
          batteryReceiver.onReceive(this, it)
        }
        observingBattery = true
        emit("waiting")
        listen(2000)
      }
    } catch (_: RuntimeException) {
      fail("unavailable")
    }
    return START_NOT_STICKY
  }

  private fun checkReady(): Boolean {
    if (!active || session != id) return false
    if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED)
      return fail(if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) ==
        PackageManager.PERMISSION_GRANTED) "approximate" else "denied")
    if (!alertsEnabled(this, config.toString(), create = false)) return fail("notifications")
    if (gps?.isProviderEnabled(LocationManager.GPS_PROVIDER) != true) return fail("disabled")
    return true
  }

  private fun fail(reason: String): Boolean {
    emit(reason)
    detach()
    stopSelf()
    return false
  }

  private fun listen(target: Long) {
    if (target == interval) return
    interval = target
    try {
      gps?.requestLocationUpdates(LocationManager.GPS_PROVIDER, target, 0f, this, Looper.getMainLooper())
    } catch (_: SecurityException) { fail("denied") }
    catch (_: IllegalArgumentException) { fail("unavailable") }
  }

  private fun emit(status: String, fix: Location? = null, low: Boolean = false) {
    if (session != id) return
    send?.invoke(Arguments.createMap().apply {
      putString("session", id)
      putString("status", status)
      if (fix != null) {
        putDouble("latitude", fix.latitude)
        putDouble("longitude", fix.longitude)
        putDouble("accuracy", fix.accuracy.toDouble())
        if (BuildConfig.DEBUG && fix.hasSpeed()) putDouble("speed", fix.speed.toDouble())
        val age = (SystemClock.elapsedRealtimeNanos() - fix.elapsedRealtimeNanos) / 1_000_000L
        putDouble("timestamp", (System.currentTimeMillis() - age).toDouble())
        putDouble("interval", interval.toDouble())
        putBoolean("lowBattery", low)
      }
    })
  }

  override fun onLocationChanged(fix: Location) {
    // Elapsed time includes deep sleep and is unaffected by wall-clock changes.
    val ageNanos = SystemClock.elapsedRealtimeNanos() - fix.elapsedRealtimeNanos
    if (!active || session != id || fix.elapsedRealtimeNanos <= lastElapsedNanos ||
        ageNanos !in -1_000_000_000L until 15_000_000_000L) return
    lastElapsedNanos = fix.elapsedRealtimeNanos
    val radius = alarm.getInt("radius")
    val valid = fix.hasAccuracy() && fix.accuracy > 0 && fix.accuracy <= min(100f, radius / 2f)
      && fix.latitude in -90.0..90.0 && fix.longitude in -180.0..180.0
    val lat = Math.toRadians(fix.latitude)
    val dest = Math.toRadians(place.getDouble("latitude"))
    val lon = Math.toRadians(fix.longitude - place.getDouble("longitude"))
    val a = sin((lat - dest)/2).pow(2) + cos(lat)*cos(dest)*sin(lon/2).pow(2)
    val meters = 12742017.6 * asin(sqrt(a.coerceIn(0.0, 1.0)))
    val low = lowBattery || getSystemService(PowerManager::class.java)?.isPowerSaveMode == true
    val target = if (valid) sampling.intervalMs(meters - radius, fix.accuracy.toDouble(),
      fix.elapsedRealtimeNanos / 1e9, fix.speed.toDouble(), low) else 0L
    if (target == 0L) {
      listen(if (valid) 1000L else 2000L)
      if (active) emit("weak")
      return
    }
    if (meters + fix.accuracy <= radius) {
      if (!checkReady()) return
      detach()
      getSharedPreferences("trip", 0).edit().putBoolean("arrived", true).apply()
      val manager = getSystemService(NotificationManager::class.java)
      val note = notification(true)
      val post = Runnable {
        try { manager?.notify(ARRIVAL, note) } catch (_: SecurityException) { /* revoked */ }
      }
      post.run()
      if (alarm.getBoolean("repeat")) {
        repeatAlert = post
        handler.postDelayed(post, 30000)
      }
      emit("arrived")
      stopSelf()
      return
    }
    listen(target)
    if (active) emit("fix", fix, low)
  }

  override fun onProviderDisabled(provider: String) { if (active) fail("disabled") }
  override fun onProviderEnabled(provider: String) {}
  @Deprecated("Legacy listener")
  override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}

  private fun detach() {
    active = false
    if (observingBattery) {
      unregisterReceiver(batteryReceiver)
      observingBattery = false
      lowBattery = false
    }
    sampling = TripSampling()
    interval = 0
    try { gps?.removeUpdates(this) } catch (_: SecurityException) {}
  }

  override fun onDestroy() {
    detach()
    if (instance === this) instance = null
    super.onDestroy()
  }
}
