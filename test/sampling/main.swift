var trip = TripSampling()
func check(_ expected: Double?, _ gap: Double, _ time: Double, _ speed: Double, _ low: Bool) {
  let actual = trip.displacement(gap: gap, accuracy: 5, time: time, speed: speed, low: low)
  precondition(actual == expected, "Unexpected displacement at time \(time)")
}

check(60, 8000, 0, 0, false)
check(90, 8000, 60, 0, true)
check(10, 8000, 150, 25, true)
check(10, 2000, 390, 25, false)
check(0, 1100, 420, 0, true) // Inferred approach speed
check(0, 310, 446, 40, false)
check(nil, -100, 447, 0, false) // Isolated jump
check(0, 230, 448, 40, false)
check(nil, -200, 449, 0, false)
check(0, -204, 450, 0, false) // Confirmed relocation
print("iOS sampling checks passed")
