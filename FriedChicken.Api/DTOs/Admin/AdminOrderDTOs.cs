using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs.Admin;

public class UpdateOrderStatusRequest
{
    [Required] public string Status { get; set; } = string.Empty;
}

public class CancelOrderAdminRequest
{
    [Required] public string Reason { get; set; } = string.Empty;
}

public class AdminUserDto
{
    public long Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Role { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
