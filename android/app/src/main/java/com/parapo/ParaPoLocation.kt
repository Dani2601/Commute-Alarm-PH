package com.parapo

import android.Manifest
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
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
  private val manager = context.getSystemService(LocationManager::class.java)
  private var listener: LocationListener? = null
  private var session: String? = null

  override fun getName() = NAME
  override fun initialize() {
    super.initialize()
    context.addLifecycleEventListener(this)
  }

  private fun emit(status: String, fix: Location? = null) {
    val token = session ?: return
    val event = Arguments.createMap().apply {
      putString("session", token)
      putString("status", status)
      if (fix != null) {
        putDouble("latitude", fix.latitude)
        putDouble("longitude", fix.longitude)
        putDouble("accuracy", if (fix.hasAccuracy()) fix.accuracy.toDouble() else -1.0)
        putDouble("timestamp", fix.time.toDouble())
      }
    }
    context.emitDeviceEvent("ParaPoFix", event)
  }

  private fun detach() {
    val old = listener ?: return
    listener = null
    try {
      manager?.removeUpdates(old)
    } catch (_: SecurityException) {
      // Permission was revoked while listening.
    }
  }

  private fun subscribe() {
    if (session == null || context.lifecycleState != LifecycleState.RESUMED) return
    detach()
    if (context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
      val coarse = context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
      emit(if (coarse == PackageManager.PERMISSION_GRANTED) "approximate" else "denied")
      return
    }
    val gps = manager ?: return emit("unavailable")
    val provider = LocationManager.GPS_PROVIDER
    try {
      if (!gps.allProviders.contains(provider)) return emit("unavailable")
      if (!gps.isProviderEnabled(provider)) return emit("disabled")
      val updates = object : LocationListener {
        override fun onLocationChanged(location: Location) {
          if (listener === this) emit("fix", location)
        }
        override fun onProviderDisabled(name: String) {
          if (listener === this) emit("disabled")
        }
        override fun onProviderEnabled(name: String) {
          if (listener === this) emit("waiting")
        }
        @Deprecated("Required on older Android versions")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
      }
      listener = updates
      emit("waiting")
      gps.requestLocationUpdates(provider, 2000L, 0f, updates, Looper.getMainLooper())
    } catch (_: SecurityException) {
      detach()
      emit("denied")
    } catch (_: IllegalArgumentException) {
      detach()
      emit("unavailable")
    }
  }

  @ReactMethod
  fun start(token: String) {
    main.post {
      session = token
      subscribe()
    }
  }

  @ReactMethod
  fun stop(token: String) {
    main.post {
      if (session == token) {
        session = null
        detach()
      }
    }
  }

  override fun onHostPause() = detach()
  override fun onHostResume() = subscribe()
  override fun onHostDestroy() {
    session = null
    detach()
  }

  override fun invalidate() {
    context.removeLifecycleEventListener(this)
    main.post { onHostDestroy() }
    super.invalidate()
  }
}
