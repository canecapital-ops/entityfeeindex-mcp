# EntityFeeIndex MCP Server

Read-only [Model Context Protocol](https://modelcontextprotocol.io/) (MCP) server over Streamable HTTP (`/mcp`, no authentication) for **EntityFeeIndex** ([entityfeeindex.com](https://entityfeeindex.com)), operated by Cane Capital LLC.

## Coverage
- **18 US states**: Arizona, California, Colorado, Delaware, Florida, Georgia, Illinois, Michigan, Nevada, New Jersey, New York, North Carolina, Ohio, Pennsylvania, Texas, Virginia, Washington, Wyoming

## Tools (all read-only)
- `list_coverage` — all 18 covered states with statutory fees and calculator links
- `lookup_state_llc_fees` — statutory formation, foreign qualification, report fees, franchise/min tax, due schedule, late penalties, and publication rules
- `calculate_llc_total_cost` — 1-to-10-year domestic or foreign statutory total (plus optional illustrative registered agent cost)
- `compare_states` — side-by-side multi-year statutory cost comparison across 2–6 states
- `get_calculator_url` — UTM-tagged link to the matching live calculator on entityfeeindex.com

## Quickstart
```bash
npm install
npm start        # http://0.0.0.0:8787/mcp (override with HOST, PORT)
npm test         # runs automated verification against dataset & live URLs
```

## License
MIT (code). Dataset is free to cite with attribution to EntityFeeIndex and a link to https://entityfeeindex.com/data/.
