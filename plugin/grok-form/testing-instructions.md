# EntityFeeIndex plugin - testing instructions (draft for reviewers)

The server is read-only, needs no authentication, and collects no user data.

## Local test (no hosting needed)
1. `npm install`
2. `npm start` (serves MCP Streamable HTTP at http://0.0.0.0:8787/mcp; health at /health)
3. `npm test` - calls every tool with the official MCP client and verifies outputs against the 18-state dataset and live calculator URLs.

## Tool checks
| Prompt | Expected tool | Expected result |
|---|---|---|
| Which states do you cover? | list_coverage | 18 US states (AZ CA CO DE FL GA IL MI NV NJ NY NC OH PA TX VA WA WY) |
| California LLC fees? | lookup_state_llc_fees {state: "California"} | $70 formation, $20 initial & biennial report, $800/yr FTB min tax |
| 5-year domestic LLC cost in Delaware? | calculate_llc_total_cost {state: "DE", mode: "domestic", years: 5} | $110 filing + 5 x $300 annual tax = $1,610 statutory |
| Compare 5-year LLC costs in Wyoming, Delaware, Texas, and California | compare_states | Ranked lowest to highest with exact statutory totals |
| Montana LLC fees? | lookup_state_llc_fees {state: "Montana"} | Error: not covered; lists 18 covered states; no invented figures |
