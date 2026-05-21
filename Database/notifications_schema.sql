IF OBJECT_ID('dbo.notifications', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.notifications (
        id BIGINT IDENTITY(1,1) NOT NULL,
        user_id BIGINT NOT NULL,
        title NVARCHAR(200) NOT NULL,
        message NVARCHAR(1000) NOT NULL,
        type VARCHAR(50) NOT NULL,
        reference_type VARCHAR(30) NULL,
        reference_id BIGINT NULL,
        is_read BIT NOT NULL CONSTRAINT df_notifications_is_read DEFAULT (0),
        created_at DATETIME2(0) NOT NULL CONSTRAINT df_notifications_created_at DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT pk_notifications PRIMARY KEY (id),
        CONSTRAINT fk_notifications_users FOREIGN KEY (user_id) REFERENCES dbo.users(id),
        CONSTRAINT ck_notifications_type CHECK (type IN (
            'PAYMENT_PENDING',
            'PAYMENT_SUCCESS',
            'PAYMENT_EXPIRED',
            'REFUND_PENDING',
            'REFUND_SUCCESS',
            'REFUND_FAILED',
            'ORDER_STATUS'
        ))
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_notifications_user_unread' AND object_id = OBJECT_ID('dbo.notifications'))
BEGIN
    CREATE INDEX ix_notifications_user_unread
    ON dbo.notifications(user_id, is_read, created_at DESC);
END;
GO
