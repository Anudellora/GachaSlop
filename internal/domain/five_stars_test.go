package domain

import "testing"

func TestFiveStarIntervals(t *testing.T) {
	pulls := []Pull{
		{ID: "new", PityGroup: "character", Rarity: 5},
		{PityGroup: "weapon", Rarity: 3},
		{PityGroup: "character", Rarity: 3},
		{PityGroup: "character", Rarity: 4},
		{ID: "old", PityGroup: "character", Rarity: 5},
		{ID: "weapon", PityGroup: "weapon", Rarity: 5},
		{PityGroup: "character", Rarity: 3},
	}
	got := FiveStarHistory(pulls)
	if len(got) != 3 || got[0].PullCount != 3 || got[0].Certainty != "exact" || got[1].PullCount != 2 || got[1].Certainty != "at_least" || got[2].PullCount != 1 {
		t.Fatalf("bad intervals: %+v", got)
	}
}
func TestWuWaLegacyOrderIsEstimated(t *testing.T) {
	pulls := []Pull{{ExternalID: "wuwa_a", PityGroup: "wuwa:1", PulledAt: "same", Rarity: 5}, {ExternalID: "wuwa_b", PityGroup: "wuwa:1", PulledAt: "same", Rarity: 5}}
	got := FiveStarHistory(pulls)
	if got[0].Certainty != "estimated" || got[1].Certainty != "estimated" {
		t.Fatal(got)
	}
	pulls[0].TimestampOrder = 2
	pulls[1].TimestampOrder = 1
	got = FiveStarHistory(pulls)
	if got[0].Certainty != "exact" || got[0].PullCount != 1 || got[1].Certainty != "at_least" {
		t.Fatal(got)
	}
	if len(FiveStarHistory(nil)) != 0 {
		t.Fatal("empty")
	}
}
