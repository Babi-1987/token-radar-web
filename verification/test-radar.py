"""Verify Token Radar in a real browser (Playwright, localhost only).

External HTTPS fails in VM Chromium, so CoinGecko + faucet responses are
stubbed with REAL fixtures captured via curl (same shape, real values).
"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

FIX = Path("/tmp/token-radar-fixtures")
PROOF = Path.home() / "workspace" / "token-radar-web" / "proof"
PROOF.mkdir(parents=True, exist_ok=True)
BASE = "http://localhost:3000"

MARKETS = (FIX / "markets.json").read_text()
FAUCET = (FIX / "faucet.json").read_text()
CHARTS = {
    ("bitcoin", "1"): (FIX / "chart-btc-1d.json").read_text(),
    ("bitcoin", "7"): (FIX / "chart-btc-7d.json").read_text(),
    ("ethereum", "1"): (FIX / "chart-eth-1d.json").read_text(),
}


def stub_routes(page):
    def handle(route):
        url = route.request.url
        if "api.coingecko.com/api/v3/coins/markets" in url:
            route.fulfill(status=200, content_type="application/json", body=MARKETS)
        elif "api.coingecko.com/api/v3/coins/" in url and "/market_chart" in url:
            parts = url.split("/coins/")[1].split("/market_chart")
            coin = parts[0]
            days = "1"
            if "days=" in url:
                days = url.split("days=")[1].split("&")[0]
            body = CHARTS.get((coin, days)) or CHARTS.get((coin, "1")) or CHARTS[("bitcoin", "1")]
            route.fulfill(status=200, content_type="application/json", body=body)
        elif "faucet.flop.network/limits" in url:
            route.fulfill(status=200, content_type="application/json", body=FAUCET)
        else:
            route.continue_()

    page.route("**/*", handle)


def check_overflow(page, label):
    m = page.evaluate(
        "() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })"
    )
    ok = m["sw"] <= m["iw"]
    print(f"[overflow] {label}: scrollWidth={m['sw']} innerWidth={m['iw']} -> {'OK' if ok else 'FAIL'}")
    return ok


def main():
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        # ---- Desktop ----
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        stub_routes(page)
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(400)
        page.screenshot(path=str(PROOF / "01-splash-desktop.png"))
        splash = page.locator("text=TOKEN RADAR").first.is_visible()
        print(f"[splash] visible right after load: {splash}")
        page.wait_for_timeout(1600)  # splash ~1.1s + exit fade
        splash_gone = page.locator('[aria-label="Skip intro"]').count() == 0
        print(f"[splash] gone after timeout: {splash_gone}")
        if not splash_gone:
            failures.append("splash did not dismiss")

        page.wait_for_selector("text=Trending by volume", timeout=15000)
        page.wait_for_timeout(1200)
        rows = page.locator("ul.divide-y > li").count()
        print(f"[list] token rows rendered: {rows}")
        if rows < 5:
            failures.append(f"only {rows} token rows")
        sel = page.locator("text=Bitcoin").first.is_visible()
        print(f"[chart] Bitcoin selected/visible: {sel}")
        page.screenshot(path=str(PROOF / "02-desktop-dashboard.png"))
        if not check_overflow(page, "desktop"):
            failures.append("desktop horizontal overflow")

        # Chart hover -> tooltip with price
        chart = page.locator('svg[data-testid="price-chart"]')
        box = chart.bounding_box()
        if box:
            page.mouse.move(box["x"] + box["width"] * 0.6, box["y"] + 120)
            page.wait_for_timeout(300)
            tip_visible = page.locator(".pointer-events-none.absolute.z-10").is_visible()
            print(f"[chart] hover tooltip visible: {tip_visible}")
            if not tip_visible:
                failures.append("chart hover tooltip did not appear")
            page.screenshot(path=str(PROOF / "03-desktop-chart-hover.png"))
        else:
            failures.append("chart svg not found")

        # Timeframe dropdown -> 7D
        page.get_by_role("button", name="24H", exact=True).click()
        page.wait_for_timeout(300)
        page.screenshot(path=str(PROOF / "04-desktop-dropdown.png"))
        page.get_by_role("option", name="7D").click()
        page.wait_for_timeout(1200)
        dd = page.locator("text=· 7D").count() > 0
        print(f"[dropdown] switched to 7D: {dd}")
        if not dd:
            failures.append("timeframe did not switch to 7D")

        # Star first token -> watchlist
        page.locator("button[aria-label^='Add ']").first.click()
        page.wait_for_timeout(300)
        page.get_by_role("button", name="Watchlist").first.click()
        page.wait_for_timeout(800)
        wl_rows = page.locator("ul.divide-y > li").count()
        print(f"[watchlist] rows after starring 1 token: {wl_rows}")
        page.screenshot(path=str(PROOF / "05-desktop-watchlist.png"))
        if wl_rows != 1:
            failures.append(f"watchlist expected 1 row, got {wl_rows}")

        # Splash once per session: reload -> no splash
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(600)
        splash_again = page.locator('[aria-label="Skip intro"]').count() > 0
        print(f"[splash] shows again after reload (should be False): {splash_again}")
        if splash_again:
            failures.append("splash showed twice in one session")
        page.close()

        # ---- Mobile ----
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
        mpage = ctx.new_page()
        stub_routes(mpage)
        mpage.goto(BASE, wait_until="networkidle")
        mpage.wait_for_timeout(1800)
        mpage.wait_for_selector("text=Trending by volume", timeout=15000)
        mpage.wait_for_timeout(800)
        if not check_overflow(mpage, "mobile"):
            failures.append("mobile horizontal overflow")
        mpage.get_by_role("button", name="Open menu").click()
        mpage.wait_for_timeout(600)
        drawer = mpage.get_by_role("button", name="Close menu").is_visible()
        print(f"[drawer] mobile drawer opens (close button visible): {drawer}")
        if not drawer:
            failures.append("mobile drawer did not open")
        mpage.screenshot(path=str(PROOF / "06-mobile-drawer.png"))
        mpage.get_by_role("button", name="Close menu").click()
        mpage.wait_for_timeout(400)
        mpage.screenshot(path=str(PROOF / "07-mobile-dashboard.png"))
        ctx.close()
        browser.close()

    print("FAILURES:" if failures else "ALL CHECKS PASSED")
    for f in failures:
        print(" -", f)
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
