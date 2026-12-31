package com.parapo

import android.Manifest
import android.location.LocationManager
import android.os.CancellationSignal
import androidx.core.location.LocationManagerCompat
import android.content.pm.PackageManager
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.common.LifecycleState
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

private const val NAME = "ParaPoLocation"

class ParaPoLocationPackage : BaseReactPackage() {
  override fun getModule(name: String, context: ReactApplicationContext): NativeModule? =
    if (name == NAME) ParaPoLocation(context) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(NAME to ReactModuleInfo(NAME, ParaPoLocation::class.java.name, false, false, false, false))
  }
}

class ParaPoLocation(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context), LifecycleEventListener {
  private val main = Handler(Looper.getMainLooper())
  private var token: String? = null
  private var pending: String? = null

  override fun getName() = NAME
  override fun initialize() {
    super.initialize()
    context.addLifecycleEventListener(this)
  }

  private fun emit(status: String) {
    val id = token ?: return
    context.emitDeviceEvent("ParaPoFix", Arguments.createMap().apply {
      putString("session", id)
      putString("status", status)
    })
  }

  private var sample: android.media.Ringtone? = null

  @ReactMethod
  fun previewSound(sound: String) {
    main.post {
      sample?.stop()
      sample = android.media.RingtoneManager.getRingtone(context, TripService.tone(context, sound))
      sample?.play()
      val current = sample
      main.postDelayed({ current?.stop() }, 2500)
    }
  }

  @ReactMethod
  fun readiness(promise: Promise) {
    val gps = context.getSystemService(LocationManager::class.java)
    val notifications = context.getSystemService(android.app.NotificationManager::class.java)
    val battery = context.getSystemService(android.os.BatteryManager::class.java)
    // Match the level used by TripService, including simulated low-battery tests.
    val level = if (BuildConfig.DEBUG) {
      val state = context.registerReceiver(null, android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED))
      val value = state?.getIntExtra(android.os.BatteryManager.EXTRA_LEVEL, -1) ?: -1
      val scale = state?.getIntExtra(android.os.BatteryManager.EXTRA_SCALE, 100) ?: 100
      if (value >= 0 && scale > 0) value * 100 / scale else null
    } else null
    promise.resolve(Arguments.createMap().apply {
      putBoolean("gps", gps?.isProviderEnabled(LocationManager.GPS_PROVIDER) == true)
      putBoolean("precise", context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED)
      putBoolean("notifications", notifications?.areNotificationsEnabled() == true)
      putBoolean("running", TripService.running)
      putInt("battery", level ?: battery?.getIntProperty(android.os.BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1)
    })
  }

  // One foreground reading for the picker. This never starts TripService.
  private var lookup: CancellationSignal? = null

  @ReactMethod
  fun locateOnce(promise: Promise) {
    main.post {
      val gps = context.getSystemService(LocationManager::class.java)
      if (context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED ||
          context.lifecycleState != LifecycleState.RESUMED || gps == null) {
        promise.resolve(null)
        return@post
      }
      lookup?.cancel()
      val request = CancellationSignal()
      lookup = request
      request.setOnCancelListener { promise.resolve(null) }
      try {
        LocationManagerCompat.getCurrentLocation(gps, LocationManager.GPS_PROVIDER, request,
          androidx.core.content.ContextCompat.getMainExecutor(context)) { fix ->
          if (lookup !== request || request.isCanceled) return@getCurrentLocation
          lookup = null
          promise.resolve(fix?.let {
            Arguments.createMap().apply {
              putDouble("latitude", it.latitude)
              putDouble("longitude", it.longitude)
              putDouble("accuracy", it.accuracy.toDouble())
              putDouble("timestamp", it.time.toDouble())
            }
          })
        }
      } catch (_: RuntimeException) {
        lookup = null
        promise.resolve(null)
      }
    }
  }

  @ReactMethod
  fun cancelLookup() {
    main.post {
      lookup?.cancel()
      lookup = null
    }
  }

  @ReactMethod
  fun recovery(promise: Promise) {
    main.post {
      val state = context.getSharedPreferences("trip", 0)
      promise.resolve(Arguments.createMap().apply {
        putString("config", state.getString("config", null))
        putBoolean("arrived", state.getBoolean("arrived", false))
        putBoolean("running", TripService.running)
      })
    }
  }

  @ReactMethod
  fun start(id: String, config: String) {
    main.post {
      token = id
      pending = config
      launch()
    }
  }

  private fun launch() {
    val config = pending ?: return
    val id = token ?: return
    if (context.lifecycleState != LifecycleState.RESUMED) return
    pending = null
    // Keep the selected stop available for explicit recovery even if access was revoked.
    val state = context.getSharedPreferences("trip", 0)
    if (state.getBoolean("arrived", false) && state.getString("config", null) == config)
      return emit("arrived")
    state.edit().putString("config", config).putBoolean("arrived", false).apply()
    if (context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
      val coarse = context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
      return emit(if (coarse == PackageManager.PERMISSION_GRANTED) "approximate" else "denied")
    }
    if (!TripService.alertsEnabled(context, config)) return emit("notifications")
    TripService.session = id
    TripService.send = { event -> context.emitDeviceEvent("ParaPoFix", event) }
    val intent = Intent(context, TripService::class.java)
      .putExtra("session", id).putExtra("config", config)
    try {
      if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent)
      else context.startService(intent)
    } catch (_: RuntimeException) {
      emit("unavailable")
    }
  }

  @ReactMethod
  fun stop(id: String) {
    main.post {
      if (token == id) {
        pending = null
        token = null
        TripService.stop(context, id)
      }
    }
  }

  @ReactMethod
  fun clear() {
    main.post {
      pending = null
      token = null
      TripService.clear(context)
    }
  }

  override fun onHostResume() {
    launch()
    TripService.refresh()
  }
  override fun onHostPause() { cancelLookup() }
  override fun onHostDestroy() {}
  override fun invalidate() {
    cancelLookup()
    context.removeLifecycleEventListener(this)
    main.post {
      if (TripService.session == token) TripService.send = null
      pending = null
    }
    super.invalidate()
  }
}
