CREATE DATABASE bus_booking;

USE bus_booking;

CREATE TABLE bus_bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    passenger_name VARCHAR(100),
    email VARCHAR(100),
    bus_type VARCHAR(50),
    source VARCHAR(50),
    destination VARCHAR(50),
    travel_date DATE,
    seats INT
);