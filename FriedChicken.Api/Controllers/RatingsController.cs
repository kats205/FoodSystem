using FriedChicken.Api.DTOs.Ratings;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
public class RatingsController : ControllerBase
{
    private readonly IRatingService _ratingService;

    public RatingsController(IRatingService ratingService)
    {
        _ratingService = ratingService;
    }

    [HttpPost("api/ratings")]
    [Authorize]
    public async Task<IActionResult> CreateRating([FromBody] CreateRatingRequest request)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            await _ratingService.CreateRatingAsync(userId, request);
            return Ok(new { message = "Cảm ơn bạn đã đánh giá món ăn!" });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("api/sellable-items/{id}/ratings/summary")]
    public async Task<ActionResult<RatingSummaryDto>> GetRatingSummary(long id)
    {
        var summary = await _ratingService.GetRatingSummaryAsync(id);
        if (summary == null) return NotFound();
        return Ok(summary);
    }
}
