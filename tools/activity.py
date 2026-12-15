import json, os, urllib.request
from pathlib import Path
query = """query { user(login:"Mister0ero") { contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { contributionCount } } } } } }"""
req = urllib.request.Request("https://api.github.com/graphql", data=json.dumps({"query":query}).encode(), headers={"Authorization":"Bearer "+os.environ["GH_TOKEN"],"Content-Type":"application/json","User-Agent":"space-profile"})
with urllib.request.urlopen(req, timeout=30) as response:
    data=json.load(response)
calendar=data["data"]["user"]["contributionsCollection"]["contributionCalendar"]
parts=['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="410" viewBox="0 0 1100 410"><rect width="1100" height="410" rx="16" fill="#080713"/><text x="30" y="35" fill="#e8e5ff" font-family="monospace" font-size="18">PUBLICLY VISIBLE CONTRIBUTIONS / 3D CALENDAR</text>']
for w,week in enumerate(calendar["weeks"]):
    for d,day in enumerate(week["contributionDays"]):
        n=day["contributionCount"]
        x=120+w*17-d*12
        y=115+w*3+d*12
        h=min(65, 4+n*4)
        parts.append(f'<g><title>{n} contributions</title><path d="M{x} {y-h} l9 -5 9 5 -9 5Z" fill="{ "#b7a4ff" if n else "#29233e"}"/><path d="M{x} {y-h} l9 5 v{h} l-9 -5Z" fill="#493477"/><path d="M{x+9} {y-h+5} l9 -5 v{h} l-9 5Z" fill="#7760b5"/></g>')
parts.append(f'<text x="30" y="390" fill="#7cf9ed" font-family="monospace" font-size="16">{calendar["totalContributions"]} contributions in the API calendar</text></svg>')
p=Path("assets/activity");p.mkdir(parents=True,exist_ok=True);(p/"calendar.svg").write_text("".join(parts),encoding="utf-8")
