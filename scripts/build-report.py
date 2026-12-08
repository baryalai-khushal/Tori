"""Create the editable and PDF report from one set of page sections."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs" / "teacher"
TITLE = "Tori Typing Tutor"
AUTHOR = "Baryalai Khushal · Faculty of Computer Science, Kabul University"
PAGES = [
    (
        "Project and architecture",
        [
            ("Problem and scope", "Tori helps learners practice a physical keyboard in English, Pashto and Dari without an internet connection. It connects guided lessons, independent practice and local progress."),
            ("Learner workflow", "The learner picks the interface and practice languages independently, checks the Windows layout and chooses a local profile or guest. Courses progress from keys to passages. Results include speed, accuracy and difficult input."),
            ("Product discussion additions", "Tori offers optional detailed statistics, a local PNG result card with the profile name hidden by default, row and accuracy milestones, and a clipboard report for bundled text."),
            ("Design tradeoff", "A physical code drives coaching while the native text input supplies committed text. This handles Shift and composition across layouts. It also requires the renderer to track edits and commit boundaries."),
        ],
    ),
    (
        "Input, scoring and evidence",
        [
            ("Multilingual input", "The exercise controls direction independently of the interface. NFC graphemes preserve spelling distinctions, digit forms and Dari half-spaces. Bundled Noto fonts and layout tables provide offline rendering and guidance."),
            ("Scoring", "WPM divides correct retained graphemes by five and by the active minutes. Accuracy uses all committed attempts, including corrected mistakes. High and low WPM use complete 10-second active intervals."),
            ("Dependability", "The sandboxed preload exposes a limited IPC surface. Electron main validates values and commits each result with any milestone awards in SQLite. Backup restore verifies the version and references before replacing the database records."),
            ("Verification", "Lint, strict TypeScript, content validation, a production build, 20 automated checks and two Windows Playwright scenarios passed. The unsigned NSIS installer completed offline Dari practice, font loading, local SQLite save, backup, restore, relaunch and uninstall on Windows 11."),
            ("Limits and academic basis", "Native review, physical keyboards, Windows 10 and independent acceptance need separate evidence. The engineering approach applies Ian Sommerville’s Software Engineering, 10th edition, to the project’s requirements, development and verification."),
        ],
    ),
]

def find_screenshot(filename):
    saved = OUTPUT / 'evidence' / filename
    if saved.exists():
        return saved
    candidates = sorted((ROOT / "test-results" / "desktop").glob(f"*/{filename}"))
    return candidates[0] if candidates else None

def diagram_docx(document):
    document.add_heading("Runtime component path", level=2)
    table = document.add_table(rows=1, cols=4)
    table.style = "Light Shading Accent 3"
    for cell, label in zip(table.rows[0].cells, ["React and engine", "Preload bridge", "Electron main", "SQLite and files"]):
        cell.text = label
    document.add_paragraph("The renderer sends typed requests to main through the preload. Main performs local writes.")

def write_docx(path, pages, screenshots):
    document = Document()
    document.core_properties.author = "Baryalai Khushal"
    document.core_properties.title = TITLE
    section = document.sections[0]
    section.top_margin = section.bottom_margin = Inches(0.7)
    section.left_margin = section.right_margin = Inches(0.8)
    for style in ["Title", "Subtitle", "Normal", "Heading 1", "Heading 2"]:
        document.styles[style].font.name = "Calibri"
        document.styles[style].font.color.rgb = RGBColor.from_string("20372B")
    document.styles["Title"].font.color.rgb = RGBColor.from_string("000000")
    for border in document.styles.element.xpath(".//w:pBdr"):
        border.getparent().remove(border)
    document.styles["Normal"].font.size = Pt(11)
    document.styles["Normal"].paragraph_format.space_after = Pt(9)
    title = document.add_paragraph(style="Title")
    title_run = title.add_run(TITLE)
    title_run.font.color.rgb = RGBColor.from_string("000000")
    document.add_paragraph("Version 1.0.0 software engineering report", "Subtitle")
    document.add_paragraph(AUTHOR)
    for index, (title, sections) in enumerate(pages):
        if index:
            document.add_page_break()
        document.add_heading(title, level=1)
        for label, paragraph in sections:
            document.add_heading(label, level=2)
            document.add_paragraph(paragraph)
        if index == 0:
            diagram_docx(document)
    if screenshots:
        document.add_page_break()
        document.add_heading("Windows application evidence", level=1)
        for image, caption in screenshots:
            picture = document.add_picture(str(image), width=Inches(5.4))
            picture._inline.docPr.set("descr", caption)
            document.add_paragraph(caption, "Caption")
    document.save(path)

def write_pdf(path, pages, screenshots):
    dark = colors.HexColor("#20372b")
    body = ParagraphStyle("body", fontName="Helvetica", fontSize=11, leading=16, textColor=dark, spaceAfter=12, alignment=TA_LEFT)
    title = ParagraphStyle("title", parent=body, fontName="Helvetica-Bold", fontSize=34, leading=39, spaceAfter=10)
    heading = ParagraphStyle("heading", parent=body, fontName="Helvetica-Bold", fontSize=23, leading=28, spaceBefore=11, spaceAfter=14)
    subheading = ParagraphStyle("subheading", parent=body, fontName="Helvetica-Bold", fontSize=13, leading=17, spaceBefore=4, spaceAfter=4)
    caption = ParagraphStyle("caption", parent=body, fontSize=9, leading=12)
    document = SimpleDocTemplate(str(path), pagesize=(612, 792), leftMargin=59, rightMargin=59,
        topMargin=51, bottomMargin=46, title=TITLE, author="Baryalai Khushal")
    flow = [Paragraph(TITLE, title), Paragraph("Version 1.0.0 software engineering report", body), Paragraph(AUTHOR, body)]
    for index, (section, items) in enumerate(pages):
        if index:
            flow.append(PageBreak())
        flow.append(Paragraph(section, heading))
        for label, paragraph in items:
            flow.extend([Paragraph(label, subheading), Paragraph(escape(paragraph), body)])
        if index == 0:
            flow.append(Paragraph("Runtime component path", subheading))
            diagram = Table([["React and engine", "Preload bridge", "Electron main", "SQLite and files"]], colWidths=[123] * 4)
            diagram.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), dark), ("TEXTCOLOR", (0, 0), (-1, -1), colors.white),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"), ("TOPPADDING", (0, 0), (-1, -1), 10), ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
                ("INNERGRID", (0, 0), (-1, -1), 1, colors.white)]))
            flow.extend([diagram, Spacer(1, 8), Paragraph("The renderer sends typed requests to main through the preload. Main performs local writes.", body)])
    if screenshots:
        flow.extend([PageBreak(), Paragraph("Windows application evidence", heading)])
        for image, text in screenshots:
            flow.extend([Image(str(image), width=5.4 * inch, height=3.25 * inch, kind="proportional"), Paragraph(text, caption)])
    def page_number(canvas, document):
        canvas.setFont("Helvetica", 9)
        canvas.setFillColor(dark)
        canvas.drawString(59, 28, "Tori 1.0.0")
        canvas.drawRightString(553, 28, str(document.page))
    document.build(flow, onFirstPage=page_number, onLaterPages=page_number)

if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--upgrade-passed", action="store_true")
    options = parser.parse_args()
    if options.upgrade_passed:
        label, summary = PAGES[1][1][3]
        PAGES[1][1][3] = (label, summary + " A labeled upgrade fixture retained its profile and lesson mastery after installing 1.0.0.")
    screenshots = [(path, description) for filename, description in [
        ("home.png", "Home with the first-lesson action on the Windows verification build."),
        ("dari-practice.png", "Dari course exercise with RTL text and an English interface."),
    ] if (path := find_screenshot(filename))]
    OUTPUT.mkdir(parents=True, exist_ok=True)
    write_docx(OUTPUT / "Tori-project-report.docx", PAGES, screenshots)
    write_pdf(OUTPUT / "Tori-project-report.pdf", PAGES, screenshots)
