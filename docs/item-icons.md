# Item icons

`web/src/data/item-icons.json` maps game item IDs to public image URLs. WuWa also has normalized English-name fallbacks for older imports.

Catalog snapshot: 2026-10-13.

- HoYo: https://github.com/EnkaNetwork/API-docs/tree/master/store — avatars/weapons catalogs for gi, hsr, zzz; images hosted at https://enka.network.
- WuWa IDs/names: https://api-v2.encore.moe/api/en/character?v=Live and https://api-v2.encore.moe/api/en/weapon?v=Live.
- WuWa images: https://github.com/ryanbenson/wuthering-waves-assets — images and images/weapons. Artwork belongs to the respective game publishers.

Missing or unavailable images show a name-based placeholder. Counts do not depend on image availability.

The five-stars API counts every rarity in each pity group, across the entire stored history. The first observed five-star has a lower-bound count. Legacy WuWa same-second pulls without timestamp_order are estimated. Reimporting available records fills timestamp_order without adding duplicates. Source-pool IDs, not localized upstream banner names, determine WuWa groups.
