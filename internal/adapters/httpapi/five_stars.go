package httpapi

import (
	"gachaslop/internal/domain"
	"net/http"
)

func (a *API) getFiveStars(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if _, err := a.repository.GetAccount(r.Context(), id); err != nil {
		a.writeApplicationError(w, err)
		return
	}
	pulls, err := a.repository.AllPulls(r.Context(), id)
	if err != nil {
		a.writeApplicationError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": domain.FiveStarHistory(pulls)})
}
