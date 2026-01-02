const express = require('express');
const mysql = require('mysql');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname)); 

// --- 1. DATABASE CONNECTION ---
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'root', // <--- CHECK YOUR PASSWORD
    database: 'bus_booking',
    multipleStatements: true
});

// --- 2. AUTO-SETUP DATABASE ---
const setupDatabase = () => {
    const createTable = `
        CREATE TABLE IF NOT EXISTS buses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            service_number VARCHAR(50),
            bus_type VARCHAR(100),
            source VARCHAR(100),
            destination VARCHAR(100),
            departure_time VARCHAR(20),
            arrival_time VARCHAR(20),
            duration VARCHAR(20),
            price DECIMAL(10,2),
            seats_available INT,
            rating DECIMAL(2,1)
        )`;

    db.query(createTable, (err) => {
        if (err) console.log("Table Error:", err);
        else {
            db.query("SELECT * FROM buses", (err, res) => {
                if (res.length === 0) {
                    console.log("Adding sample buses...");
                    const sql = `INSERT INTO buses (service_number, bus_type, source, destination, departure_time, arrival_time, duration, price, seats_available, rating) VALUES 
                        ('2561', 'Indra AC Seater', 'Hyderabad', 'Vijayawada', '17:15', '22:30', '05h 15m', 528, 32, 3.5),
                        ('4045', 'Super Luxury Non-AC', 'Hyderabad', 'Vijayawada', '15:45', '21:45', '06h 00m', 450, 27, 3.8),
                        ('3859', 'Volvo AC Sleeper', 'Hyderabad', 'Vijayawada', '21:00', '06:00', '09h 00m', 850, 15, 4.5)`;
                    db.query(sql);
                }
            });
        }
    });

    const createBookingTable = `CREATE TABLE IF NOT EXISTS bus_bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        passenger_name VARCHAR(100),
        email VARCHAR(100),
        bus_type VARCHAR(100),
        source VARCHAR(100),
        destination VARCHAR(100),
        travel_date VARCHAR(50),
        seats INT
    )`;
    db.query(createBookingTable);
};
setupDatabase();

// --- 3. ROUTES ---

// Home Page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Search Logic
app.get('/search', (req, res) => {
    const { source, destination } = req.query;
    const sql = "SELECT * FROM buses WHERE source = ? AND destination = ?";
    
    db.query(sql, [source, destination], (err, results) => {
        if (err) return res.send("Error: " + err.message);

        let html = `
        <html>
        <head>
            <title>Search Results</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
            <style>
                .btn-danger { background-color: #d84e55; border: none; }
                .btn-danger:hover { background-color: #c0392b; }
            </style>
        </head>
        <body class="bg-light p-4">
            <div class="container">
                <a href="/" class="btn btn-outline-secondary mb-3">← Back to Home</a>
                <h3 class="mb-4 text-danger fw-bold">${results.length} Buses Found</h3>`;

        if (results.length > 0) {
            results.forEach(bus => {
                html += `
                <div class="card mb-3 shadow-sm p-3 border-0">
                    <div class="row align-items-center">
                        <div class="col-md-3">
                            <h5 class="text-danger fw-bold">#${bus.service_number}</h5>
                            <small class="text-muted">${bus.bus_type}</small>
                        </div>
                        <div class="col-md-5 text-center">
                            <h4>${bus.departure_time} ➔ ${bus.arrival_time}</h4>
                            <small class="text-muted">${bus.duration}</small>
                        </div>
                        <div class="col-md-4 text-end">
                            <h3 class="fw-bold">₹${bus.price}</h3>
                            <a href="/?bus_type=${encodeURIComponent(bus.bus_type)}&price=${bus.price}" class="btn btn-danger w-100">Select Seats</a>
                        </div>
                    </div>
                </div>`;
            });
        } else {
            html += `<div class="alert alert-warning">No buses found. Try Hyderabad to Vijayawada.</div>`;
        }
        
        html += `</div></body></html>`;
        res.send(html);
    });
});

// --- 4. BOOKING LOGIC (UPDATED WITH STYLED RECEIPT) ---
app.post('/book', (req, res) => {
    const { name, email, bus_type, source, destination, date, seats, price } = req.body;
    const sql = "INSERT INTO bus_bookings SET ?";
    
    // Calculate total price for receipt display
    // Note: We are trusting the frontend price for this receipt view, 
    // in a real app you would recalculate it here.
    
    db.query(sql, { passenger_name: name, email, bus_type, source, destination, travel_date: date, seats }, (err, result) => {
        if (err) return res.send("Error");

        // SEND BEAUTIFUL HTML RECEIPT
        res.send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Booking Confirmed</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
                <style>
                    body { background-color: #f4f5f7; font-family: 'Segoe UI', sans-serif; }
                    .main-header { background-color: #d84e55; padding: 20px; color: white; text-align: center; margin-bottom: 30px; }
                    .receipt-card { max-width: 600px; margin: 0 auto; border: none; border-top: 5px solid #d84e55; }
                    .success-icon { font-size: 50px; color: #388e3c; margin-bottom: 10px; }
                    .btn-print { background-color: #d84e55; color: white; }
                    .btn-print:hover { background-color: #c0392b; color: white; }
                </style>
            </head>
            <body>

                <div class="main-header">
                    <h2><i class="fas fa-bus"></i> Online Bus Booking</h2>
                </div>

                <div class="container">
                    <div class="card receipt-card shadow p-4 text-center">
                        <div class="mb-3">
                            <i class="fas fa-check-circle success-icon"></i>
                            <h2 class="text-success fw-bold">Booking Confirmed!</h2>
                            <p class="text-muted">Thank you for booking with us. Your ticket details are below.</p>
                        </div>
                        
                        <div class="text-start bg-light p-3 rounded">
                            <div class="row mb-2">
                                <div class="col-6 text-muted">Ticket ID:</div>
                                <div class="col-6 fw-bold">#BUS-${result.insertId}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-6 text-muted">Passenger Name:</div>
                                <div class="col-6 fw-bold">${name}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-6 text-muted">Email:</div>
                                <div class="col-6 fw-bold">${email}</div>
                            </div>
                            <hr>
                            <div class="row mb-2">
                                <div class="col-6 text-muted">Bus Service:</div>
                                <div class="col-6 fw-bold">${bus_type}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-6 text-muted">Route:</div>
                                <div class="col-6 fw-bold">${source} ➔ ${destination}</div>
                            </div>
                             <div class="row mb-2">
                                <div class="col-6 text-muted">Date:</div>
                                <div class="col-6 fw-bold">${date}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-6 text-muted">Seats:</div>
                                <div class="col-6 fw-bold">${seats}</div>
                            </div>
                             <div class="row mb-2">
                                <div class="col-6 text-muted">Total Paid:</div>
                                <div class="col-6 fw-bold text-success fs-5">₹${price}</div>
                            </div>
                        </div>

                        <div class="mt-4">
                            <button onclick="window.print()" class="btn btn-print px-4 me-2"><i class="fas fa-print"></i> Print Ticket</button>
                            <a href="/" class="btn btn-outline-secondary px-4">Book Another</a>
                        </div>

                    </div>
                </div>

            </body>
            </html>
        `);
    });
});

// Port 3009
app.listen(3009, () => {
    console.log("Server running at http://localhost:3009");
});