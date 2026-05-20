using FriedChicken.Api.DTOs.Admin;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/admin/reports")]
[Authorize(Roles = "ADMIN")]
public class AdminReportsController : ControllerBase
{
    private readonly IAdminReportService _adminReportService;

    public AdminReportsController(IAdminReportService adminReportService)
    {
        _adminReportService = adminReportService;
    }

    [HttpGet("revenue")]
    public async Task<ActionResult<List<RevenueReportDto>>> GetRevenue(
        [FromQuery] DateTime? startDate, 
        [FromQuery] DateTime? endDate, 
        [FromQuery] string groupBy = "day")
    {
        var start = startDate ?? DateTime.UtcNow.AddDays(-30);
        var end = endDate ?? DateTime.UtcNow;

        return Ok(await _adminReportService.GetRevenueReportAsync(start, end, groupBy));
    }

    [HttpGet("top-items")]
    public async Task<ActionResult<List<TopSellingItemDto>>> GetTopItems(
        [FromQuery] string? itemType, 
        [FromQuery] int limit = 10)
    {
        return Ok(await _adminReportService.GetTopSellingItemsAsync(itemType, limit));
    }
}
