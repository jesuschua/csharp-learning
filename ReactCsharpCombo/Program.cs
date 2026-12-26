var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/greet", (string? name, CancellationToken cancellationToken) =>
{
    string greeting = CreateGreeting(name);
    return TypedResults.Ok(new GreetingResponse(greeting));
})
.WithName("GetGreeting")
.WithSummary("Creates a greeting.");

app.Run();

static string CreateGreeting(string? name)
{
    if (string.IsNullOrWhiteSpace(name))
        name = "Guest";

    return $"Hello, {name}!";
}

/// <summary>A greeting returned by the API.</summary>
public sealed record GreetingResponse(string Message);