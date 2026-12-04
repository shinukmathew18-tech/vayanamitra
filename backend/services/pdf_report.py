import io
import os
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _register_malayalam_font() -> str:
    """Register a Windows Malayalam-capable TrueType font if present, else Helvetica."""
    candidates = [
        ("NirmalaUI", r"C:\Windows\Fonts\Nirmala.ttc"),
        ("Kartika", r"C:\Windows\Fonts\kartika.ttf"),
    ]
    for font_name, font_path in candidates:
        if os.path.exists(font_path):
            try:
                if font_name not in pdfmetrics.getRegisteredFontNames():
                    pdfmetrics.registerFont(TTFont(font_name, font_path, subfontIndex=0))
                return font_name
            except Exception:
                continue
    return "Helvetica"


def build_progress_pdf(student_info: dict, summary: dict, difficult_units: list, attempts: list) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36,
    )

    body_font = _register_malayalam_font()
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=6,
    )
    cell_style = ParagraphStyle(
        "MalayalamCell",
        parent=styles["Normal"],
        fontName=body_font,
        fontSize=10,
        leading=14,
    )

    elements = []

    # Header
    elements.append(Paragraph("VAYANAMITRA — Student Reading Progress Report", title_style))
    generated_on = datetime.now().strftime("%d %b %Y, %I:%M %p")
    elements.append(
        Paragraph(
            f"Malayalam Reading Support System for Children with Dyslexia | Generated: {generated_on}",
            subtitle_style,
        )
    )

    # Student Information Table
    student_table_data = [
        ["Student Name:", student_info.get("full_name", "Student"), "Grade Level:", student_info.get("grade_level") or "N/A"],
        ["Email / Account:", student_info.get("email", "Guest Session"), "Report Mode:", student_info.get("mode", "Standard")],
    ]
    student_table = Table(student_table_data, colWidths=[95, 175, 90, 160])
    student_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
            ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#CBD5E1")),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("PADDING", (0, 0), (-1, -1), 6),
        ])
    )
    elements.append(student_table)
    elements.append(Spacer(1, 12))

    # Summary KPIs
    elements.append(Paragraph("1. Reading Performance Summary", section_style))
    kpi_data = [
        ["Exercises Completed", "Average Accuracy", "Total Practice Time", "Flagged Difficult Units"],
        [
            str(summary.get("completed_count", 0)),
            f"{summary.get('avg_accuracy', 0)}%",
            f"{summary.get('total_time_sec', 0)} sec",
            str(summary.get("difficult_count", 0)),
        ],
    ]
    kpi_table = Table(kpi_data, colWidths=[130, 130, 130, 130])
    kpi_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#EFF6FF")),
            ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 1), (-1, 1), 12),
            ("TEXTCOLOR", (0, 1), (-1, 1), colors.HexColor("#1E3A8A")),
            ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#93C5FD")),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#BFDBFE")),
            ("PADDING", (0, 0), (-1, -1), 8),
        ])
    )
    elements.append(kpi_table)

    # Difficult Units Table
    elements.append(Paragraph("2. Flagged Difficult Syllables & Conjuncts", section_style))
    if difficult_units:
        diff_rows = [["#", "Syllable / Conjunct Unit", "Flag / Error Count", "Recommended Action"]]
        for idx, item in enumerate(difficult_units, start=1):
            count = item.get("error_count", 1)
            action = "High priority — slow audio drill" if count >= 3 else "Guided syllable repetition"
            diff_rows.append([
                str(idx),
                Paragraph(str(item.get("grapheme", "")), cell_style),
                f"{count}x",
                action,
            ])
        diff_table = Table(diff_rows, colWidths=[35, 165, 110, 210])
        diff_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#9F1239")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (0, 0), (0, -1), "CENTER"),
                ("ALIGN", (2, 0), (2, -1), "CENTER"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#FFF1F2")]),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#FECDD3")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#FFE4E6")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(diff_table)
    else:
        elements.append(Paragraph("No difficult syllables or conjuncts currently flagged.", styles["Normal"]))

    # Recent Reading Attempts Table
    elements.append(Paragraph("3. Recent Reading Exercise Log", section_style))
    if attempts:
        att_rows = [["#", "Level", "Malayalam Text", "Accuracy", "Time", "Status"]]
        for idx, att in enumerate(attempts[:12], start=1):
            ex = att.get("reading_exercises") or {}
            att_rows.append([
                str(idx),
                str(ex.get("level", att.get("level", "word"))).capitalize(),
                Paragraph(str(ex.get("malayalam_text", att.get("malayalam_text", "—"))), cell_style),
                f"{att.get('accuracy_score', 100)}%",
                f"{att.get('time_taken_sec', 0)}s",
                str(att.get("status", "completed")).capitalize(),
            ])
        att_table = Table(att_rows, colWidths=[30, 65, 225, 65, 55, 80])
        att_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#065F46")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (0, 0), (0, -1), "CENTER"),
                ("ALIGN", (3, 0), (5, -1), "CENTER"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#ECFDF5")]),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#A7F3D0")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1FAE5")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(att_table)
    else:
        elements.append(Paragraph("No completed reading attempts recorded yet.", styles["Normal"]))

    doc.build(elements)
    buffer.seek(0)
    return buffer