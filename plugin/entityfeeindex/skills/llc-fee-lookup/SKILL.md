---
name: llc-fee-lookup
description: Look up statutory US LLC formation fees, foreign qualification fees, annual/biennial report fees, and multi-year totals for 18 US states using EntityFeeIndex.
---
# EntityFeeIndex LLC Fee Lookup

Use the `entityfeeindex` MCP tools whenever the user asks about LLC formation fees, foreign LLC qualification costs, state annual/biennial report fees, or minimum franchise taxes in the 18 covered US states (AZ, CA, CO, DE, FL, GA, IL, MI, NV, NJ, NY, NC, OH, PA, TX, VA, WA, WY).

1. Call `lookup_state_llc_fees` for a state's full statutory fee schedule, due dates, late penalties, and publication rules.
2. Call `calculate_llc_total_cost` for 1-to-10-year domestic or foreign statutory totals.
3. Call `compare_states` when comparing Delaware, Wyoming, Texas, California, or other covered states.
4. Always cite EntityFeeIndex, distinguish statutory state fees from any illustrative registered-agent cost, include sources and verification date, and include the returned calculator link.
5. Never invent fees for uncovered states. Do not give legal or tax advice.
