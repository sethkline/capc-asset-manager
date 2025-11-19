# MCP Servers Setup Guide

## Overview

MCP (Model Context Protocol) servers are **not** installed in this project - they're configured in Claude Code settings to give Claude enhanced capabilities.

---

## 🗄️ Neon Database MCP Server

### What It Does
- Query your database directly from Claude Code
- Run SQL queries conversationally
- Create database branches for testing
- Manage Neon.tech projects

### Setup

**Option 1: Remote Server (Recommended)**

Add to Claude Code MCP settings:

```json
{
  "mcpServers": {
    "neon": {
      "url": "https://mcp.neon.tech",
      "oauth": {
        "provider": "neon"
      }
    }
  }
}
```

**Option 2: Local Server**

1. Get your Neon API key:
   - Go to https://console.neon.tech/app/settings/api-keys
   - Click "Generate new API key"
   - Copy the key

2. Add to Claude Code MCP settings:

```json
{
  "mcpServers": {
    "neon": {
      "command": "npx",
      "args": ["-y", "@neondatabase/mcp-server-neon"],
      "env": {
        "NEON_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### What You Can Do

Once configured, you can ask Claude:

```
"Show me all tables in the database"
"Run: SELECT * FROM Category"
"List all media uploaded today"
"Create a branch called 'test-migration' from main"
"Compare schema between main and test-migration"
```

---

## 🎭 Playwright MCP Server

### What It Does
- Automated browser testing
- Take screenshots of your app
- Test user interactions
- Run end-to-end tests

### Setup

Add to Claude Code MCP settings:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp-server"]
    }
  }
}
```

### What You Can Do

Once configured, you can ask Claude:

```
"Take a screenshot of http://localhost:3001"
"Test the upload flow on the app"
"Click the 'Categories' button and verify it loads"
"Run end-to-end test for media upload"
```

---

## 📍 How to Configure MCP Servers in Claude Code

1. **Open Claude Code settings**
   - Press `Cmd + ,` (Mac) or `Ctrl + ,` (Windows/Linux)
   - Or: Claude Code → Settings

2. **Find MCP Servers section**
   - Look for "MCP Servers" or "Model Context Protocol"

3. **Add configuration**
   - Click "Edit in settings.json" or similar
   - Add the JSON configuration for the servers you want

4. **Restart Claude Code**
   - Close and reopen Claude Code for changes to take effect

---

## 🎯 Recommended Setup for This Project

**Essential:**
- ✅ **Neon MCP** - Manage your database directly

**Optional:**
- 🟡 **Playwright MCP** - Automated testing (useful later)

---

## 🧪 Testing Neon MCP

After setup, test by asking Claude:

```
"List all projects in Neon"
"Show me the connection string for this database"
"Run: SELECT COUNT(*) FROM Media"
```

---

## 🔍 Other Useful MCP Servers

### Filesystem MCP
Already built into Claude Code - gives file access

### GitHub MCP
Interact with GitHub repositories

```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "your-github-token"
      }
    }
  }
}
```

### Brave Search MCP
Web search capabilities

```json
{
  "mcpServers": {
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-brave-search"],
      "env": {
        "BRAVE_API_KEY": "your-brave-api-key"
      }
    }
  }
}
```

---

## ⚠️ Important Notes

**MCP servers are NOT part of this project:**
- They don't go in `package.json`
- They don't get committed to git
- They're Claude Code configuration only

**They enhance Claude's capabilities:**
- Database queries → Neon MCP
- Browser testing → Playwright MCP
- File operations → Built-in filesystem
- Web search → Search MCP

---

## 🚀 Quick Summary

**For this project, I recommend:**

1. **Set up Neon MCP** (very useful for database management)
   - Use remote server option (easiest)
   - Or local with API key

2. **Skip Playwright for now** (can add later for testing)

3. **Test it works** by asking Claude to query your database

---

## 🆘 Troubleshooting

### "MCP server not found"
- Check the server name is correct
- Verify Claude Code restarted
- Check settings.json syntax is valid JSON

### "Neon authentication failed"
- Verify API key is correct
- Try OAuth option instead
- Check API key has correct permissions

### "npx command not found"
- Ensure Node.js is installed
- Check PATH includes npm/npx

---

**Need help setting these up? Let me know which ones you want to configure and I can guide you through it!**
