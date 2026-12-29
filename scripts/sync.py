"""Build a deterministic public snapshot. No credentials are shipped to the browser."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
import json
import os
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
config = json.loads((ROOT / "data/profile.json").read_text(encoding="utf-8-sig"))
user = config["user"]
cache = ROOT / "data/github.json"


def github(path):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "portfolio-sync"}
    if os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urlopen(Request("https://api.github.com/" + path, headers=headers), timeout=35) as r:
        return json.load(r)


def search(query):
    rows = []
    for page in range(1, 11):
        params = urlencode(dict(q=f"{query} is:public -user:{user}", per_page=100, page=page))
        result = github("search/issues?" + params)
        if result["incomplete_results"] or result["total_count"] > 1000:
            raise RuntimeError("Incomplete GitHub search. Keeping previous snapshot.")
        rows.extend(result["items"])
        if len(rows) >= result["total_count"]:
            return rows
    raise RuntimeError("Incomplete pagination")


def build():
    merged = search(f"is:pr is:merged author:{user}")
    active = search(f"is:pr is:open author:{user}")
    projects = config["featuredProjects"]
    names = {i["repository_url"].split("/repos/")[1] for i in merged + active}
    names.update(f"{user}/{repo}" for repo in projects.values())

    def repo_info(name):
        r = github("repos/" + name)
        return name, r

    with ThreadPoolExecutor(4) as pool:
        repos = dict(pool.map(repo_info, sorted(names)))

    def item(i):
        repo = i["repository_url"].split("/repos/")[1]
        r = repos[repo]
        key = f"{repo}#{i['number']}"
        if (r["fork"] or r["private"] or r["owner"]["login"].lower() == user.lower()
                or key in config["exclude"] or repo in config["exclude"]):
            return None
        pr = i.get("pull_request", {})
        title = re.sub(r"^[\w-]+(?:\([^)]*\))?!?:\s*", "", i["title"])
        return dict(repo=repo, label=config["names"].get(repo, repo), number=i["number"],
                    url=i["html_url"], text=config["highlights"].get(key, title),
                    date=(pr.get("merged_at") or i["updated_at"])[:10],
                    status="Merged" if pr.get("merged_at") else "Open PR",
                    stars=r["stargazers_count"], highlight=key in config["highlights"],
                    kind=i["title"].lower().split("(")[0].split(":")[0])

    completed = list(filter(None, map(item, merged)))
    if not completed or any(i["status"] != "Merged" for i in completed):
        raise ValueError("Unexpected merge data")
    cutoff = (datetime.now(timezone.utc).date() - timedelta(days=config["activeDays"])).isoformat()
    pending = [i for i in map(item, active) if i and i["date"] >= cutoff]
    featured = {}
    for slot, name in projects.items():
        r = repos[f"{user}/{name}"]
        if not r["private"] and not r["fork"]:
            featured[slot] = dict(name=name, language=r["language"], url=r["html_url"],
                                  description=r["description"], stars=r["stargazers_count"],
                                  forks=r["forks_count"])
    return dict(user=user, limit=config["limit"], merged=completed, active=pending,
                projects=featured)


if __name__ == "__main__":
    data = build()
    output = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    tmp = cache.with_suffix(".tmp")
    tmp.write_text(output, encoding="utf8")
    tmp.replace(cache)
    print(len(data["merged"]), "merged,", len(data["active"]), "active")
