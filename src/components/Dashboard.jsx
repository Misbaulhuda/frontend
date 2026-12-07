
import { useEffect, useState } from "react";
import API from "../api";

function Dashboard({ onLogout }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);

  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Fetch appointments
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/appointments");

      setAppointments(response.data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load appointments."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch available slots
  const fetchAvailableSlots = async (selectedDate) => {
    if (!selectedDate) {
      setAvailableSlots([]);
      setTime("");
      return;
    }

    try {
      setSlotsLoading(true);
      setBookingMessage("");
      setAvailableSlots([]);
      setTime("");

      const response = await API.get(
        `/appointments/available-slots?date=${selectedDate}`
      );

      // Supports common backend response formats
      const slots =
        response.data.availableSlots ||
        response.data.slots ||
        response.data.data?.availableSlots ||
        [];

      setAvailableSlots(slots);

      if (slots.length > 0) {
        setTime(slots[0]);
      }
    } catch (err) {
      setAvailableSlots([]);

      setBookingMessage(
        err.response?.data?.message ||
        "Unable to load available slots."
      );
    } finally {
      setSlotsLoading(false);
    }
  };

  // Book appointment
  const handleBooking = async (e) => {
    e.preventDefault();

    if (!date || !time) {
      setBookingMessage("Please select a date and time.");
      return;
    }

    setBookingLoading(true);
    setBookingMessage("");

    try {
      await API.post("/appointments", {
        date,
        time,
      });

      setBookingMessage("Appointment booked successfully!");

      setDate("");
      setTime("");
      setAvailableSlots([]);

      await fetchAppointments();
    } catch (err) {
      setBookingMessage(
        err.response?.data?.message ||
        "Unable to book appointment."
      );

      // Refresh slots in case the selected slot was just booked
      await fetchAvailableSlots(date);
    } finally {
      setBookingLoading(false);
    }
  };

  // Cancel appointment
  const handleCancel = async (appointmentId) => {
    const confirmCancel = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmCancel) return;

    try {
      await API.patch(
        `/appointments/${appointmentId}/cancel`
      );

      alert("Appointment cancelled successfully!");

      await fetchAppointments();

      if (date) {
        await fetchAvailableSlots(date);
      }
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to cancel appointment."
      );
    }
  };

  // Update appointment
  const handleUpdate = async (
    appointmentId,
    newDate,
    newTime
  ) => {
    try {
      await API.put(`/appointments/${appointmentId}`, {
        date: newDate,
        time: newTime,
      });

      alert("Appointment updated successfully!");

      await fetchAppointments();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to update appointment."
      );
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  return (
    <div className="dashboard">

      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div>
          <h1>Appointment Dashboard</h1>
          <p>Manage your appointments in one place.</p>
        </div>

        <button onClick={onLogout}>
          Logout
        </button>
      </header>

      <section className="dashboard-content">

        {/* Booking Form */}
        <div className="booking-section">
          <h2>Book a New Appointment</h2>

          <form
            onSubmit={handleBooking}
            className="booking-form"
          >
            <label>Select Date</label>

            <input
              type="date"
              value={date}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => {
                const selectedDate = e.target.value;

                setDate(selectedDate);
                setAvailableSlots([]);
                setTime("");
                setBookingMessage("");

                fetchAvailableSlots(selectedDate);
              }}
              required
            />

            <label>Select Time</label>

            <select
              value={time}
              onChange={(e) => setTime(e.target.value)}
              disabled={
                !date ||
                slotsLoading ||
                availableSlots.length === 0
              }
              required
            >
              {slotsLoading && (
                <option value="">Loading slots...</option>
              )}

              {!slotsLoading &&
                availableSlots.length === 0 && (
                  <option value="">
                    No slots available
                  </option>
                )}

              {!slotsLoading &&
                availableSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
            </select>

            <button
              type="submit"
              disabled={
                bookingLoading ||
                slotsLoading ||
                !date ||
                !time
              }
            >
              {bookingLoading
                ? "Booking..."
                : "Book Appointment"}
            </button>
          </form>

          {bookingMessage && (
            <p className="message">
              {bookingMessage}
            </p>
          )}
        </div>

        {/* Appointment List */}
        <div className="dashboard-title">
          <h2>My Appointments</h2>

          <button onClick={fetchAppointments}>
            Refresh
          </button>
        </div>

        {loading && (
          <p>Loading appointments...</p>
        )}

        {error && (
          <p className="message">{error}</p>
        )}

        {!loading &&
          !error &&
          appointments.length === 0 && (
            <p>
              No appointments found. Book your first appointment!
            </p>
          )}

        {!loading && appointments.length > 0 && (
          <div className="appointment-list">

            {appointments.map((appointment) => (
              <div
                className="appointment-card"
                key={appointment._id}
              >
                <h3>Appointment</h3>

                <p>
                  <strong>Date:</strong>{" "}
                  {new Date(
                    appointment.date
                  ).toLocaleDateString()}
                </p>

                <p>
                  <strong>Time:</strong>{" "}
                  {appointment.time}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  {appointment.status}
                </p>

                {appointment.status === "Pending" && (
                  <>
                    <button
                      className="cancel-button"
                      onClick={() =>
                        handleCancel(appointment._id)
                      }
                    >
                      Cancel Appointment
                    </button>

                    <button
                      className="update-button"
                      onClick={() => {
                        const newDate = window.prompt(
                          "Enter new date (YYYY-MM-DD):"
                        );

                        if (!newDate) return;

                        const newTime = window.prompt(
                          "Enter new time (e.g. 03:00 PM):",
                          appointment.time
                        );

                        if (!newTime) return;

                        handleUpdate(
                          appointment._id,
                          newDate,
                          newTime
                        );
                      }}
                    >
                      Update Appointment
                    </button>
                  </>
                )}
              </div>
            ))}

          </div>
        )}

      </section>
    </div>
  );
}

export default Dashboard;
