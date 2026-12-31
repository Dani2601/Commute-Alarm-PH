import com.parapo.TripSampling;

class CheckSampling {
  static void expect(long expected, long actual) {
    if (actual != expected) throw new AssertionError("Expected " + expected + ", got " + actual);
  }

  public static void main(String[] args) {
    TripSampling trip = new TripSampling();
    expect(60000, trip.intervalMs(8000, 5, 0, 0, false));
    expect(90000, trip.intervalMs(8000, 5, 60, 0, true));
    expect(15000, trip.intervalMs(8000, 5, 150, 25, true));
    expect(5000, trip.intervalMs(2000, 5, 390, 25, false));
    expect(2000, trip.intervalMs(800, 5, 430, 30, true));
    expect(1000, trip.intervalMs(350, 5, 445, 0, true)); // Inferred approach speed
    expect(1000, trip.intervalMs(310, 5, 446, 40, false));
    expect(0, trip.intervalMs(-100, 5, 447, 0, false)); // Isolated jump
    expect(1000, trip.intervalMs(230, 5, 448, 40, false));
    expect(0, trip.intervalMs(-200, 5, 449, 0, false));
    expect(2000, trip.intervalMs(-204, 5, 450, 0, false)); // Confirmed relocation
    System.out.println("Android sampling checks passed");
  }
}
