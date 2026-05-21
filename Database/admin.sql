INSERT INTO users (full_name, email, password_hash, phone, default_address, role, status, created_at, updated_at)
VALUES 
(
    N'Quản trị viên', 
    'adminsystem@gmail.com', 
    '$2b$10$bMI/YiqLDmGL7T9s1koKkeOXiviH/8LyEvB8bjinBlQvwpJLE0GPK', 
    '0988888888', 
    N'Trụ sở chính', 
    'ADMIN', 
    'ACTIVE', 
    GETDATE(), 
    GETDATE()
),
(
    N'Bảo Khánh', 
    'npbaokhanhpro@gmail.com', 
    '$2b$10$.GK.TlR3wTvmP9uDOON11.3VQBoPM81Efd7oFOCegZf5/KxohKaOO', 
    '0912345678', 
    N'Khu phố 6, Linh Trung, Thủ Đức', 
    'USER', 
    'ACTIVE', 
    GETDATE(), 
    GETDATE()
);
