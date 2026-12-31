// Per-watch distances from the alarm boundary in metres, times in seconds.
struct TripSampling {
  private struct Sample {
    let gap, accuracy, time: Double
  }
  private var previous: Sample?
  private var candidate: Sample?

  // nil requests confirmation of a jump. Zero requests every available fix.
  mutating func displacement(gap: Double, accuracy: Double, time: Double,
                             speed: Double, low: Bool) -> Double? {
    let current = Sample(gap: gap, accuracy: accuracy, time: time)
    func plausible(_ from: Sample) -> Bool {
      abs(gap - from.gap) <= 85 * (time - from.time) + accuracy + from.accuracy + 20
    }
    if let previous, !plausible(previous), candidate.map(plausible) != true {
      candidate = current
      return nil
    }
    var approach = 0.0
    if let previous, time > previous.time, plausible(previous) {
      approach = (previous.gap - gap - previous.accuracy - accuracy) / (time - previous.time)
    }
    previous = current
    candidate = nil
    let velocity = max(approach, speed.isFinite && speed > 0 ? speed : 0)
    if gap <= 1000 || (velocity >= 15 && gap <= velocity * 45) { return 0 }
    if velocity >= 15 { return 10 }
    let spacing = gap <= 5000 || velocity >= 10 ? 15.0 : (gap <= 20000 ? 60.0 : 120.0)
    return low && velocity < 10 ? spacing * 1.5 : spacing
  }
}
