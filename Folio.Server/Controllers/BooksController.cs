using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public sealed class BooksController(IBookService bookService) : ControllerBase
{
    private readonly IBookService _bookService = bookService;

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<BookResponse>> Get(Guid id)
    {
        var book = await _bookService.GetAsync(id);
        return book is null ? NotFound() : Ok(book);
    }
    
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BookResponse>>> GetAll()
        => Ok(await _bookService.GetAllAsync());

    [HttpGet("filter")]
    public async Task<ActionResult<IReadOnlyList<BookResponse>>> GetFiltered([FromQuery] Dictionary<string, string> filters)
        => Ok(await _bookService.GetFilteredAsync(filters));

    [HttpGet("search")]
    public async Task<ActionResult<IReadOnlyList<GoogleBookResult>>> Search([FromQuery] string q)
        => Ok(await _bookService.SearchAsync(q));

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<BookResponse>> Create([FromBody] CreateBookRequest request)
    {
        var book = await _bookService.CreateAsync(request);
        return Created($"/api/books/{book.Id}", book);
    }

    [HttpPost("import")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<BookResponse>> Import([FromQuery] string? volumeId, [FromQuery] string? isbn, [FromQuery] string? title, [FromQuery] string? author)
    {
        if (!string.IsNullOrWhiteSpace(volumeId) &&
            await _bookService.IsImportedAsync(volumeId.Trim()))
        {
            return Conflict("This book is already in the library.");
        }

        try
        {
            var book = await _bookService.ImportAsync(volumeId, isbn, title, author);
            return book is null ? NotFound("No matching book found on Google Books.") : Ok(book);
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message);
        }
    }

    [HttpPatch("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<BookResponse>> Update(Guid id, [FromBody] UpdateBookRequest request)
    {
        var book = await _bookService.UpdateAsync(id, request);
        return book is null ? NotFound() : Ok(book);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult> Delete(Guid id)
    {
        var deleted = await _bookService.DeleteAsync(id);
        return deleted ? NoContent() : NotFound();
    }
}
