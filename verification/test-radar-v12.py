"""Verify Token Radar v12-merge redesign in a real browser (Playwright).

External HTTPS fails in VM Chromium, so CoinGecko + faucet responses are
stubbed with REAL fixtures captured via curl (same shape, real values).
Serves the production build via `next start` on :3000.
"""
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

FIX = Path("/tmp/token-radar-fixtures")
PROOF = Path.home() / "workspace" / "token-radar-web" / "proof"
PROOF.mkdir(parents=True, exist_ok=True)
BASE = "http://localhost:3000"

MARKETS = (FIX / "markets.json").read_text()
FAUCET = (FIX / "flop-limits.json").read_text()
CHAIN = (FIX / "flop-chain.json").read_text()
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
        elif "faucet.flop.network/chain" in url:
            route.fulfill(status=200, content_type="application/json", body=CHAIN)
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


def console_errors(page):
    errs = []
    page.on("console", lambda msg: errs.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))
    return errs


def main():
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        # ---- Desktop ----
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errs = console_errors(page)
        stub_routes(page)
        page.goto(BASE, wait_until="domcontentloaded")
        try:
            page.wait_for_selector('[aria-label="Skip intro"]', timeout=4000)
            splash = True
        except Exception:
            splash = False
        page.screenshot(path=str(PROOF / "v12-splash-desktop.png"))
        print(f"[splash] visible right after load: {splash}")
        if not splash:
            failures.append("splash did not show on first load")
        page.wait_for_timeout(1600)
        splash_gone = page.locator('[aria-label="Skip intro"]').count() == 0
        print(f"[splash] gone after timeout: {splash_gone}")
        if not splash_gone:
            failures.append("splash did not dismiss")
        seen = page.evaluate("sessionStorage.getItem('token-radar-splash-seen')")
        print(f"[splash] sessionStorage key set: {seen}")
        if seen != "1":
            failures.append("splash did not record sessionStorage key")

        page.wait_for_selector("text=Trending by volume", timeout=15000)
        page.wait_for_timeout(2500)  # SpeedCounters roll up
        rows = page.locator("ul.divide-y > li").count()
        print(f"[list] token rows rendered: {rows}")
        if rows < 5:
            failures.append(f"only {rows} token rows")

        # SpeedCounter: Price stat settles to a real formatted USD value
        # (read the sr-only value — the reels' DOM holds all 10 digits).
        price_text = page.evaluate(
            """() => {
              const els = [...document.querySelectorAll('p')].filter(e => e.textContent.trim().toUpperCase() === 'PRICE');
              if (!els.length) return null;
              const card = els[0].closest('.rounded-2xl');
              const sr = card ? card.querySelector('.sr-only') : null;
              return sr ? sr.textContent : null;
            }"""
        )
        print(f"[speedcounter] price card text: {price_text!r}")
        if not price_text or not re.search(r"\$\d[\d,]*\.\d{2}", price_text):
            failures.append("SpeedCounter price did not settle to a USD value")
        # 24h change stat settles to a signed percent
        chg = page.evaluate(
            """() => {
              const els = [...document.querySelectorAll('p')].filter(e => e.textContent.trim().toUpperCase() === '24H CHANGE');
              if (!els.length) return null;
              const card = els[0].closest('.rounded-2xl');
              const sr = card ? card.querySelector('.sr-only') : null;
              return sr ? sr.textContent : null;
            }"""
        )
        print(f"[speedcounter] 24h change card text: {chg!r}")
        if not chg or not re.search(r"[+-]\d+\.\d+%", chg):
            failures.append("SpeedCounter 24h change did not settle to a percent")

        page.screenshot(path=str(PROOF / "v12-home-desktop.png"))
        if not check_overflow(page, "desktop"):
            failures.append("desktop horizontal overflow")

        # Fixed sidebar stays pinned after scrolling to the bottom
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.wait_for_timeout(400)
        side = page.locator("aside").first.bounding_box()
        print(f"[fixed] desktop sidebar top after scroll: {side['y'] if side else None}")
        if not side or abs(side["y"]) > 1:
            failures.append("desktop sidebar did not stay pinned on scroll")

        # Chart hover -> tooltip with price
        page.evaluate("window.scrollTo(0, 0)")
        chart = page.locator('svg[data-testid="price-chart"]')
        box = chart.bounding_box()
        if box:
            page.mouse.move(box["x"] + box["width"] * 0.6, box["y"] + 120)
            page.wait_for_timeout(300)
            tip_visible = page.locator(".pointer-events-none.absolute.z-10").is_visible()
            print(f"[chart] hover tooltip visible: {tip_visible}")
            if not tip_visible:
                failures.append("chart hover tooltip did not appear")
            # Chart click-to-inspect -> inspector panel
            page.mouse.click(box["x"] + box["width"] * 0.6, box["y"] + 120)
            page.wait_for_timeout(400)
            insp = page.locator('[data-testid="chart-inspector"]')
            insp_visible = insp.is_visible()
            print(f"[chart] click inspector visible: {insp_visible}")
            if not insp_visible:
                failures.append("chart click-to-inspect panel did not appear")
            else:
                txt = insp.inner_text()
                print(f"[chart] inspector text: {txt!r}")
                if "pinned" not in txt.lower() or "range high" not in txt.lower():
                    failures.append("inspector panel missing expected fields")
                page.screenshot(path=str(PROOF / "v12-chart-click.png"))
                insp.get_by_role("button", name="Clear").click()
                page.wait_for_timeout(300)
                if page.locator('[data-testid="chart-inspector"]').count() > 0:
                    failures.append("inspector did not clear")
                else:
                    print("[chart] inspector cleared OK")
        else:
            failures.append("chart svg not found")

        # Timeframe dropdown -> 7D
        page.get_by_role("button", name="24H", exact=True).click()
        page.wait_for_timeout(300)
        page.get_by_role("option", name="7D").click()
        page.wait_for_timeout(1500)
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
        page.screenshot(path=str(PROOF / "v12-watchlist.png"))
        if wl_rows != 1:
            failures.append(f"watchlist expected 1 row, got {wl_rows}")

        # Splash once per session: reload -> no splash
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(600)
        splash_again = page.locator('[aria-label="Skip intro"]').count() > 0
        print(f"[splash] shows again after reload (should be False): {splash_again}")
        if splash_again:
            failures.append("splash showed twice in one session")

        # ---- FLOP route (desktop) ----
        page.goto(BASE + "/flop", wait_until="networkidle")
        page.wait_for_selector("text=Daily cap", timeout=15000)
        page.wait_for_timeout(2500)
        for section in ["FLOP Testnet", "Daily cap", "Claim grants", "Sponsor capacity", "Chain"]:
            vis = page.locator(f"text={section}").first.is_visible()
            print(f"[flop] section '{section}' visible: {vis}")
            if not vis:
                failures.append(f"FLOP section missing: {section}")
        # FLOP balance comes from the fresh fixture, not a hardcoded value
        _bal_n = float(json.loads(FAUCET)["faucet"]["balanceFlop"])
        _bal_txt = (
            f"{_bal_n / 1e9:.1f}B"
            if _bal_n >= 1e9
            else f"{_bal_n / 1e6:.1f}M"
            if _bal_n >= 1e6
            else f"{_bal_n / 1e3:.1f}K"
        ) + " FLOP"
        bal = page.evaluate(
            """(want) => {
              const els = [...document.querySelectorAll('.sr-only')];
              return els.some((e) => e.textContent.trim() === want);
            }""",
            _bal_txt,
        )
        print(f"[flop] faucet balance from fixture ({_bal_txt}) visible: {bal}")
        if not bal:
            failures.append("FLOP balance did not render")
        page.screenshot(path=str(PROOF / "v12-flop-desktop.png"))
        if not check_overflow(page, "desktop flop"):
            failures.append("desktop flop horizontal overflow")

        # Console errors: ignore the known localhost insights 404 AND the
        # VM-proxy tunnel failures for remote CoinGecko images (external
        # HTTPS fails in VM Chromium; real browsers load them fine).
        real_errs = [
            e
            for e in errs
            if "_vercel/insights" not in e
            and "ERR_TUNNEL_CONNECTION_FAILED" not in e
        ]
        print(f"[console] errors (excl. insights 404): {real_errs}")
        if real_errs:
            failures.append(f"console errors: {real_errs[:3]}")
        page.close()

        # ---- Tablet ----
        ctx = browser.new_context(viewport={"width": 768, "height": 1024})
        tpage = ctx.new_page()
        stub_routes(tpage)
        tpage.goto(BASE, wait_until="networkidle")
        tpage.wait_for_timeout(1800)
        tpage.wait_for_selector("text=Trending by volume", timeout=15000)
        tpage.wait_for_timeout(1200)
        if not check_overflow(tpage, "tablet"):
            failures.append("tablet horizontal overflow")
        tpage.screenshot(path=str(PROOF / "v12-home-tablet.png"))
        ctx.close()

        # ---- Mobile ----
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
        mpage = ctx.new_page()
        stub_routes(mpage)
        mpage.goto(BASE, wait_until="networkidle")
        mpage.wait_for_timeout(1800)
        mpage.wait_for_selector("text=Trending by volume", timeout=15000)
        mpage.wait_for_timeout(1500)
        if not check_overflow(mpage, "mobile"):
            failures.append("mobile horizontal overflow")
        mpage.get_by_role("button", name="Open menu").click()
        mpage.wait_for_timeout(600)
        drawer = mpage.get_by_role("button", name="Close menu").is_visible()
        print(f"[drawer] mobile drawer opens (close button visible): {drawer}")
        if not drawer:
            failures.append("mobile drawer did not open")
        mpage.screenshot(path=str(PROOF / "v12-mobile-drawer.png"))
        mpage.get_by_role("button", name="Close menu").click()
        mpage.wait_for_timeout(400)
        # Mobile sticky header stays pinned on scroll
        mpage.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        mpage.wait_for_timeout(400)
        hdr = mpage.locator("header").first.bounding_box()
        print(f"[fixed] mobile header top after scroll: {hdr['y'] if hdr else None}")
        if not hdr or abs(hdr["y"]) > 1:
            failures.append("mobile header did not stay pinned on scroll")
        mpage.evaluate("window.scrollTo(0, 0)")
        mpage.screenshot(path=str(PROOF / "v12-home-mobile.png"))
        # Mobile FLOP route
        mpage.goto(BASE + "/flop", wait_until="networkidle")
        mpage.wait_for_selector("text=Daily cap", timeout=15000)
        mpage.wait_for_timeout(1500)
        if not check_overflow(mpage, "mobile flop"):
            failures.append("mobile flop horizontal overflow")
        mpage.screenshot(path=str(PROOF / "v12-flop-mobile.png"))
        ctx.close()
        browser.close()

    print("FAILURES:" if failures else "ALL CHECKS PASSED")
    for f in failures:
        print(" -", f)
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
