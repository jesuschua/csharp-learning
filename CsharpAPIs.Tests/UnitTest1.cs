namespace CsharpAPIs.Tests;

public class IsPrimeTests
{
    [TestCase(0, false)]
    [TestCase(1, false)]
    [TestCase(2, true)]
    [TestCase(9, false)]
    [TestCase(13, true)]
    [TestCase(17, true)]
    public void Checker_returns_whether_number_is_prime(long number, bool expected)
    {
        var result = IsPrime.Checker(number);

        Assert.That(result.IsPrime, Is.EqualTo(expected));
    }
}

public class TextArtGeneratorTests
{
    [Test]
    public void Generate_is_repeatable()
    {
        var first = TextArtGenerator.Generate("  MORNING   in Kyoto  ");
        var second = TextArtGenerator.Generate("morning in kyoto");

        Assert.That(first.Seed, Is.EqualTo(second.Seed));
        Assert.That(first.NormalizedText, Is.EqualTo(second.NormalizedText));
        Assert.That(first.Flow.Paths.Count, Is.EqualTo(second.Flow.Paths.Count));
        Assert.That(first.Flow.Paths[0].Color, Is.EqualTo(second.Flow.Paths[0].Color));
        Assert.That(first.Flow.Paths[0].Points.Count, Is.EqualTo(second.Flow.Paths[0].Points.Count));
    }

    [Test]
    public void Generate_contains_four_patterns()
    {
        var art = TextArtGenerator.Generate("quiet revolution");

        Assert.That(art.Flow.Paths, Has.Count.GreaterThan(0));
        Assert.That(art.Voronoi.Circles, Has.Count.GreaterThan(0));
        Assert.That(art.Branching.Lines, Has.Count.GreaterThan(0));
        Assert.That(art.Hilbert.Points, Has.Count.EqualTo(1024));
    }

    [Test]
    public void Generate_uses_text_dependent_palettes_and_geometry()
    {
        var first = TextArtGenerator.Generate("morning in Kyoto");
        var second = TextArtGenerator.Generate("jazz in the rain");

        Assert.That(first.Seed, Is.Not.EqualTo(second.Seed));
        Assert.That(first.Palette, Is.Not.EqualTo(second.Palette));
    }
}