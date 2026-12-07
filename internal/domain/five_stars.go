package domain

// FiveStarDrop describes the interval ending at this drop, including the drop itself.
type FiveStarDrop struct {
	Pull
	PullCount int    `json:"pull_count"`
	Certainty string `json:"certainty"`
}

// Input is newest first, as returned by AllPulls. Count every rarity separately per pity group.
func FiveStarHistory(pulls []Pull) []FiveStarDrop {
	result := make([]FiveStarDrop, 0)
	count := map[string]int{}
	seen := map[string]bool{}
	uncertain := map[string]bool{}
	tie := map[string]int{}
	for _, p := range pulls {
		tie[p.PityGroup+"|"+p.PulledAt]++
	}
	for i := len(pulls) - 1; i >= 0; i-- {
		p := pulls[i]
		key := p.PityGroup
		count[key]++
		ambiguous := len(p.ExternalID) >= 5 && p.ExternalID[:5] == "wuwa_" && p.TimestampOrder == 0 && tie[key+"|"+p.PulledAt] > 1
		uncertain[key] = uncertain[key] || ambiguous
		if p.Rarity != 5 {
			continue
		}
		certainty := "exact"
		if !seen[key] {
			certainty = "at_least"
		}
		if uncertain[key] {
			certainty = "estimated"
		}
		result = append(result, FiveStarDrop{Pull: p, PullCount: count[key], Certainty: certainty})
		count[key] = 0
		seen[key] = true
		uncertain[key] = ambiguous
	}
	for i, j := 0, len(result)-1; i < j; i, j = i+1, j-1 {
		result[i], result[j] = result[j], result[i]
	}
	return result
}
