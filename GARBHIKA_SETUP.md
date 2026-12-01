# Garbhika local database setup

The booking backend writes each MongoDB operation individually. A local standalone MongoDB server can be used; a replica set is not required for the booking flow.

Set the backend `.env` connection string to your local database and restart the API:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/garbhika
```

You can also use a MongoDB Atlas connection string as `MONGODB_URI`.

Because these writes are independent, a later operation can fail after an earlier one has succeeded. The API includes conditional updates and cleanup for booking and payment flows, but this does not provide the all-or-nothing rollback guarantees of a MongoDB transaction. Review the affected booking or payment record if an external payment provider or the database becomes unavailable mid-request.


## Temporary booking payment bypass and Brevo email

When either `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` is absent, consultation checkout is skipped and no payment is collected. An available slot is confirmed after the customer reviews and confirms the summary; a preferred-time request stays pending until the expert accepts it. The booking is visible to the customer and expert. No demo accounts or bookings are created.

Configure Brevo in the backend `.env` and restart the API. The sender address must be verified in Brevo:

```env
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=verified-sender@yourdomain.com
CLIENT_URL=http://localhost:5173
```

Email notifications cover account OTP and verification, password reset and changes, expert application decisions, booking status changes and reminders. Booking email contains the service, expert, appointment time, status and payment state.
