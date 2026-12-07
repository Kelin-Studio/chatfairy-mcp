# ChatFairy MCP: install for Cline and other agents

ChatFairy is a remote MCP server. There is nothing to clone, build or install, and no API key.

Add this to the Cline MCP settings (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "chatfairy": {
      "url": "https://chatfairy.chat/api/mcp/public",
      "type": "streamableHttp"
    }
  }
}
```

Tools: `explain_chatfairy`, `get_pricing`, `estimate_whatsapp_cost` (all read-only).

Optional account endpoint with OAuth 2.1 (dynamic client registration): `https://chatfairy.chat/api/mcp`.
It adds `list_conversations`, `get_conversation`, `search_conversations`, `list_knowledge`, `list_bookings`,
`list_available_slots`, `get_usage`, `reply_to_conversation`, `takeover_conversation`, `resume_ai`,
`add_note`, `upsert_faq` and `create_booking`.

Check it works: ask "What would 3,000 WhatsApp service conversations a month cost in Singapore?"
