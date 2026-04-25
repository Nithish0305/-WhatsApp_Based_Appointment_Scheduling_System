-- Seed Doctors
INSERT INTO doctors (name, specialization) VALUES ('Dr. Arjun Mehta', 'General Physician');
INSERT INTO doctors (name, specialization) VALUES ('Dr. Priya Sharma', 'Cardiologist');
INSERT INTO doctors (name, specialization) VALUES ('Dr. Ravi Kumar', 'Dermatologist');
INSERT INTO doctors (name, specialization) VALUES ('Dr. Neha Patel', 'Neurologist');
INSERT INTO doctors (name, specialization) VALUES ('Dr. Anil Verma', 'Orthopedic');

-- Seed Sample Appointments
INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543210', 1, 'Dr. Arjun Mehta', '2026-05-01 10:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543211', 2, 'Dr. Priya Sharma', '2026-05-01 14:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543212', 3, 'Dr. Ravi Kumar', '2026-05-02 11:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543213', 4, 'Dr. Neha Patel', '2026-05-02 15:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543214', 5, 'Dr. Anil Verma', '2026-05-03 09:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543215', 1, 'Dr. Arjun Mehta', '2026-05-03 13:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543216', 2, 'Dr. Priya Sharma', '2026-05-04 10:00:00', 'confirmed', CURRENT_TIMESTAMP);

INSERT INTO whatsapp_appointments (user_phone, doctor_id, doctor_name, slot, status, created_at)
VALUES ('+919876543217', 3, 'Dr. Ravi Kumar', '2026-05-04 16:00:00', 'confirmed', CURRENT_TIMESTAMP);
