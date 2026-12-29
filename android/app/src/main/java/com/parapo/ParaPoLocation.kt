package com.parapo

import android.Manifest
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
  override fun onHostPause() {}
  override fun onHostDestroy() {}
  override fun invalidate() {
    context.removeLifecycleEventListener(this)
    main.post {
      if (TripService.session == token) TripService.send = null
      pending = null
    }
    super.invalidate()
  }
}
