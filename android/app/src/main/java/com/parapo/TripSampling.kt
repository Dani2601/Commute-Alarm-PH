package com.parapo

import kotlin.math.abs
import kotlin.math.max

/** Per-watch state. Distances are metres from the alarm boundary, times are seconds. */
internal class TripSampling {
  private data class Sample(val gap: Double, val accuracy: Double, val time: Double)
  private var previous: Sample? = null
  private var candidate: Sample? = null

  // Zero requests a fresh reading before displaying this point or deciding arrival.
  fun intervalMs(gap: Double, accuracy: Double, time: Double, speed: Double, low: Boolean): Long {
    val current = Sample(gap, accuracy, time)
    val last = previous
    fun plausible(from: Sample): Boolean =
      abs(gap - from.gap) <= 85 * (time - from.time) + accuracy + from.accuracy + 20

    // Allow fast trains and GPS uncertainty. Confirm an abrupt relocation with a second fix.
    if (last != null && !plausible(last) && candidate?.let(::plausible) != true) {
      candidate = current
      return 0
    }
    previous = current
    candidate = null
    val approach = if (last != null && time > last.time && plausible(last))
      (last.gap - gap - last.accuracy - accuracy) / (time - last.time) else 0.0
    val velocity = max(approach, if (speed.isFinite() && speed > 0) speed else 0.0)
    // Never stretch the final approach to save power.
    return when {
      velocity >= 15 && gap <= max(300.0, velocity * 15) -> 1000
      gap <= 250 || (velocity >= 15 && gap <= 1000) -> 2000
      gap <= 1000 || (velocity >= 20 && gap <= 5000) -> 5000
      gap <= 5000 || velocity >= 20 -> if (low && velocity < 10) 20000 else 15000
      velocity >= 10 -> 30000
      gap <= 20000 -> if (low) 90000 else 60000
      else -> 120000
    }
  }
}
