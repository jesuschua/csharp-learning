var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi("v2", options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info.Title = "My Greeting API";
        document.Info.Version = "2.0.0";
        return Task.CompletedTask;
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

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