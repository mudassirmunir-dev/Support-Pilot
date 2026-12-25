"""Regenerate the public draft PDFs and exact, public citation index with ReportLab."""
import json
from pathlib import Path

from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth

ROOT = Path(__file__).resolve().parents[2]
DOCS = {
    "policy": ("Support & privacy", "How to get an answer or request help from a person.", [
        ("What does SupportPilot do?", [
            "SupportPilot answers customer questions using published business policies.",
            "Visitors can ask general questions without signing in.",
            "Private account requests require verified support.",
        ]),
        ("How do I set up my assistant?", [
            "Create a business workspace and verify your email.",
            "Upload a text PDF, choose public documents and publish your assistant.",
            "Share the help link or copy the widget code into your website.",
        ]),
        ("What happens to my information?", [
            "SupportPilot stores memberships, documents, questions, answers and tickets.",
            "An AI provider may receive your question and relevant policy passages.",
            "Refreshing guest chat clears the screen but does not delete stored messages.",
        ]),
        ("Who handles support tickets?", [
            "Choose Open a ticket and confirm your request to reach the support team.",
            "Workspace owners can review the ticket and related conversation.",
            "Use the private tracking link in your email to read the reply.",
        ]),
    ]),
    "rules": ("Rules for using Pilot", "Guidance for visitors, workspace owners and support teams.", [
        ("What should stay private?", [
            "Never share passwords, API keys or payment details in public chat.",
            "Keep personal records out of public questions and policy documents.",
            "Do not share invitations or private ticket tracking links.",
        ]),
        ("What files can I upload?", [
            "Only upload documents you have permission to use.",
            "Upload an unlocked text PDF of up to 5 MB and 100 pages.",
            "Scanned documents need text recognition before upload.",
        ]),
        ("Who can access a workspace?", [
            "Use your own account and access only authorized workspaces.",
            "Do not impersonate other users or bypass usage limits.",
            "Visitors may see quoted passages from any selected public document.",
        ]),
        ("How do I keep published answers current?", [
            "After replacing a PDF, select and publish the new version.",
            "Unpublish the assistant to withdraw the portal from public access.",
            "Check the cited page and ask the business to review exceptions.",
        ]),
    ]),
    "pricing": ("Plans & pricing", "Workspace limits and checkout availability for this release.", [
        ("Free plan", [
            "The Free plan allows 100 questions per workspace per month.",
            "The Free plan allows up to 5 documents per workspace.",
        ]),
        ("Pro plan", [
            "The Pro plan allows 5,000 questions per workspace per month.",
            "The Pro plan allows up to 100 documents per workspace.",
            "The Pro subscription price is pending approval.",
        ]),
        ("How are questions counted?", [
            "Guest and member questions share the workspace allowance.",
            "An accepted question counts even if the AI provider fails.",
            "Retries with the same request ID in the same conversation count once.",
            "Question limits reset at the start of each UTC calendar month.",
        ]),
        ("Can I pay online?", [
            "Live checkout is unavailable in this release.",
            "Sandbox checkout is for testing only.",
            "Ask SupportPilot for confirmed pricing and billing terms.",
        ]),
    ]),
}


def build():
    index = {}
    for key, (title, subtitle, items) in DOCS.items():
        path = ROOT / "frontend/public/pilot" / f"SupportPilot-{key}.pdf"
        path.parent.mkdir(exist_ok=True)
        c = Canvas(str(path), pagesize=(595, 842), invariant=1)
        c.setTitle("SupportPilot | " + title)
        blue, ink, gray = "#144CEB", "#10172C", "#40516C"

        def line(x, y, text, size=12, color=ink, bold=False):
            font = "Helvetica-Bold" if bold else "Helvetica"
            assert x + stringWidth(text, font, size) <= 560, text
            c.setFillColor(HexColor(color))
            c.setFont(font, size)
            c.drawString(x, y, text)

        c.setFillColor(HexColor(blue))
        c.roundRect(44, 768, 32, 32, 8, fill=1, stroke=0)
        line(54, 777, "P", 18, "#FFFFFF", True)
        line(85, 777, "SupportPilot", 18, ink, True)
        line(422, 780, "DRAFT   /   REVIEW   02", 10, blue, True)
        line(44, 697, title, 36, ink, True)
        line(44, 667, subtitle, 13, gray)
        for i, (heading, lines) in enumerate(items):
            y = 607 - 130 * i
            c.setStrokeColor(HexColor("#D5DEF2"))
            c.line(44, y + 27, 550, y + 27)
            line(44, y, f"0{i+1}", 12, blue, True)
            line(85, y, heading, 16, ink, True)
            for j, sentence in enumerate(lines):
                line(85, y - 24 - 17 * j, sentence, 12, gray)
                assert sentence not in index
                index[sentence] = key
        c.setFillColor(HexColor("#EEF4FF"))
        c.roundRect(44, 50, 507, 48, 9, fill=1, stroke=0)
        line(61, 70, "Review draft for local testing. Pending approval before publication.", 11, blue, True)
        c.save()
    (ROOT / "frontend/src/pilot-sources.json").write_text(
        json.dumps(index, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    build()
