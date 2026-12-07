using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record CreateBookRequest(
    [Required, StringLength(255)] string Title,
    [StringLength(255)] string? Author,
    [Range(0, int.MaxValue)] int PageCount,
    string[]? Topics = null,
    int? PublishedYear = null,
    string? Description = null,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record UpdateBookRequest(
    [StringLength(255)] string? Title = null,
    [StringLength(255)] string? Author = null,
    [Range(0, int.MaxValue)] int? PageCount = null,
    string[]? Topics = null,
    int? PublishedYear = null,
    string? Description = null,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record BookResponse(
    Guid Id,
    string Title,
    string? Author,
    int PageCount,
    string[] Topics,
    int? PublishedYear,
    string? Description,
    string? Thumbnail);

// Public shape for Google Books search results exposed to clients.
public sealed record GoogleBookResult(
    string Id,
    string? Title,
    string[]? Authors,
    string[]? Categories,
    string? Thumbnail,
    string? PublishedDate,
    bool IsImported);

// Minimal shapes for the Google Books volumes endpoint.
internal sealed record GoogleVolume(
    string Id,
    GoogleVolumeInfo? VolumeInfo);

internal sealed record GoogleVolumesResponse(
    GoogleVolume[]? Items);

internal sealed record GoogleVolumeInfo(
    string? Title,
    string[]? Authors,
    int? PageCount,
    string[]? Categories,
    GoogleImageLinks? ImageLinks,
    GoogleIndustryIdentifier[]? IndustryIdentifiers,
    string? PublishedDate,
    string? Description);

internal sealed record GoogleImageLinks(
    string? Thumbnail);

internal sealed record GoogleIndustryIdentifier(
    string? Type,
    string? Identifier);
