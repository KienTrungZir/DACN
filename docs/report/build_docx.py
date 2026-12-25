import os
import re
from pathlib import Path
from PIL import Image as PilImage
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

BASE_DIR = Path(__file__).resolve().parent
IMG_DIR = BASE_DIR / "images"
OUTPUT_PATH = BASE_DIR / "BaoCao_DoAnChuyenNganh_Classo.docx"
FINAL_OUTPUT_PATH = BASE_DIR / "BaoCao_DoAnChuyenNganh_Classo_FINAL.docx"
DIAGRAM_COUNTER = [0]

# Printable width on A4 (21.0 cm) with Left=3.0 cm and Right=2.0 cm -> 16.0 cm
PRINT_WIDTH_CM = 16.0


def set_cell_shading(cell, fill_hex: str):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_cell_margins(cell, top=60, bottom=60, left=95, right=95):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, color="BFBFBF", sz="4", val="single"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f"</w:tblBorders>"
    )
    tblPr.append(borders)


def remove_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f"</w:tblBorders>"
    )
    tblPr.append(borders)


def set_cell_bottom_dotted(cell):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:bottom w:val="dotted" w:sz="6" w:space="0" w:color="555555"/>'
        f"</w:tcBorders>"
    )
    tcPr.append(borders)


def set_row_cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:cantSplit"))


def set_row_header(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))


def remove_page_borders(section):
    """Explicitly clear page borders so Sections 2 & 3 do NOT inherit the cover border."""
    sectPr = section._sectPr
    for old in sectPr.findall(qn("w:pgBorders")):
        sectPr.remove(old)
    pgBorders = parse_xml(
        f'<w:pgBorders {nsdecls("w")}>'
        f'<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f"</w:pgBorders>"
    )
    sectPr.append(pgBorders)


def set_cover_page_borders(section):
    """Apply the official HUTECH Khoa CNTT double-line cover border (from [3]_Trang_bia_DACN.doc)."""
    sectPr = section._sectPr
    pgBorders = parse_xml(
        f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page">'
        f'<w:top w:val="thinThickSmallGap" w:sz="24" w:space="24" w:color="000000"/>'
        f'<w:left w:val="thinThickSmallGap" w:sz="24" w:space="24" w:color="000000"/>'
        f'<w:bottom w:val="thickThinSmallGap" w:sz="24" w:space="24" w:color="000000"/>'
        f'<w:right w:val="thickThinSmallGap" w:sz="24" w:space="24" w:color="000000"/>'
        f"</w:pgBorders>"
    )
    sectPr.append(pgBorders)


def add_field(paragraph, instruction: str, placeholder_text: str = ""):
    run = paragraph.add_run()
    run.font.name = "Times New Roman"
    run.font.size = Pt(13)
    fldChar1 = OxmlElement("w:fldChar")
    fldChar1.set(qn("w:fldCharType"), "begin")
    instrText = OxmlElement("w:instrText")
    instrText.set(qn("xml:space"), "preserve")
    instrText.text = f" {instruction} "
    fldChar2 = OxmlElement("w:fldChar")
    fldChar2.set(qn("w:fldCharType"), "separate")
    fldChar3 = OxmlElement("w:fldChar")
    fldChar3.set(qn("w:fldCharType"), "end")
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    if placeholder_text:
        t_run = paragraph.add_run(placeholder_text)
        t_run.font.name = "Times New Roman"
        t_run.font.size = Pt(12)
        t_run.font.italic = True
        t_run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    end_run = paragraph.add_run()
    end_run._r.append(fldChar3)


def enable_update_fields_on_open(doc: Document):
    settings = doc.settings.element
    update_fields = OxmlElement("w:updateFields")
    update_fields.set(qn("w:val"), "true")
    settings.append(update_fields)


def configure_section_margins(section, top_cm=2.0, bottom_cm=2.5, left_cm=3.0, right_cm=2.0):
    """Exact HUTECH Khoa CNTT margins: A4, Top 2.0cm, Bottom 2.5cm, Left 3.0cm, Right 2.0cm."""
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(left_cm)
    section.right_margin = Cm(right_cm)
    section.top_margin = Cm(top_cm)
    section.bottom_margin = Cm(bottom_cm)
    section.footer_distance = Cm(1.25)
    section.header_distance = Cm(1.25)


def set_run_font(run, size=13, bold=False, italic=False, underline=False, color=None):
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.underline = underline
    if color is not None:
        run.font.color.rgb = color
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), "Times New Roman")
    rFonts.set(qn("w:hAnsi"), "Times New Roman")
    rFonts.set(qn("w:eastAsia"), "Times New Roman")
    rFonts.set(qn("w:cs"), "Times New Roman")


def configure_styles(doc: Document):
    """Exact HUTECH Khoa CNTT typography:
    - Normal: Times New Roman 13pt, 1.5 lines, Justify
    - Heading 1 (Chương): 16pt Bold, Center
    - Heading 2 (Mục): 14pt Bold, Left
    - Heading 3 (Tiểu mục): 14pt Italic (NOT bold), Left
    - Heading 4 (Tiểu mục con): 13pt Underline (NOT bold), Left
    """
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(13)
    normal.font.color.rgb = RGBColor(0, 0, 0)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    normal.paragraph_format.line_spacing = 1.5
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    heading_specs = [
        ("Heading 1", 16, True, False, False, WD_ALIGN_PARAGRAPH.CENTER, 6, 12),
        ("Heading 2", 14, True, False, False, WD_ALIGN_PARAGRAPH.LEFT, 10, 6),
        ("Heading 3", 14, False, True, False, WD_ALIGN_PARAGRAPH.LEFT, 8, 4),
        ("Heading 4", 13, False, False, True, WD_ALIGN_PARAGRAPH.LEFT, 6, 3),
    ]
    for level, size, bold, italic, underline, align, sb, sa in heading_specs:
        st = doc.styles[level]
        st.font.name = "Times New Roman"
        st.font.size = Pt(size)
        st.font.bold = bold
        st.font.italic = italic
        st.font.underline = underline
        st.font.color.rgb = RGBColor(0, 0, 0)
        st._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
        st.paragraph_format.line_spacing = 1.5
        st.paragraph_format.alignment = align
        st.paragraph_format.space_before = Pt(sb)
        st.paragraph_format.space_after = Pt(sa)
        st.paragraph_format.first_line_indent = Cm(0)
        st.paragraph_format.keep_with_next = True

    # Ensure TOC 1..3 styles use clean compact Times New Roman 12pt (prevents blank overflow page)
    for toc_name in ["TOC 1", "TOC 2", "TOC 3", "TOC Heading"]:
        if toc_name in doc.styles:
            tst = doc.styles[toc_name]
            tst.font.name = "Times New Roman"
            tst.font.size = Pt(12)
            tst.font.color.rgb = RGBColor(0, 0, 0)
            tst.paragraph_format.line_spacing = 1.1
            tst.paragraph_format.space_before = Pt(1)
            tst.paragraph_format.space_after = Pt(1)

    # Custom caption styles for auto-updating List of Figures & List of Tables
    for style_name, align, bold, italic, sb, sa, keep_next in [
        ("FigureCaption", WD_ALIGN_PARAGRAPH.CENTER, False, True, 3, 8, False),
        ("TableCaption", WD_ALIGN_PARAGRAPH.LEFT, True, False, 8, 4, True),
    ]:
        st = doc.styles.add_style(style_name, 1)
        st.font.name = "Times New Roman"
        st.font.size = Pt(12)
        st.font.bold = bold
        st.font.italic = italic
        st.font.color.rgb = RGBColor(0, 0, 0)
        st._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
        st.paragraph_format.line_spacing = 1.25
        st.paragraph_format.alignment = align
        st.paragraph_format.space_before = Pt(sb)
        st.paragraph_format.space_after = Pt(sa)
        st.paragraph_format.first_line_indent = Cm(0)
        st.paragraph_format.keep_with_next = keep_next


def clean_inline_tex(text: str) -> str:
    """Replace inline LaTeX markers cleanly for Times New Roman rendering."""
    repl = [
        (r"$\mathbf{e}_c$", "e_c"),
        (r"$\mathbf{e}_q$", "e_q"),
        (r"$e_c \in \mathbb{R}^{768}$", "e_c ∈ ℝ⁷⁶⁸"),
        (r"$e_q \in \mathbb{R}^{768}$", "e_q ∈ ℝ⁷⁶⁸"),
        (r"$d_{cos}(e_c, e_q) \in [0, 2]$", "d_cos(e_c, e_q) ∈ [0, 2]"),
        (r"$vectorScore \in [0, 1]$", "vectorScore ∈ [0, 1]"),
        (r"$ftsScore \ge 0$", "ftsScore ≥ 0"),
        (r"$hybridScore \in [0, 1]$", "hybridScore ∈ [0, 1]"),
        (r"$(\Delta x_j, \Delta y_j)$", "(Δx_j, Δy_j)"),
        (r"$(\Delta c_x, \Delta c_y)$", "(Δc_x, Δc_y)"),
        (r"$\Delta t$", "Δt"),
        (r"$S_{torso}$", "S_torso"),
        (r"$v_{arm}(t)$", "v_arm(t)"),
        (r"$d_{norm}(A, B)$", "d_norm(A, B)"),
        (r"$\ge 0,35$", "≥ 0,35"),
        (r"$1,0$", "1,0"),
        (r"$j$", "j"),
        (r"$\text{ftsScore}$", "ftsScore"),
    ]
    for k, v in repl:
        text = text.replace(k, v)
    # Strip any remaining lone $ around simple inline math
    text = re.sub(r"\$([^$]+)\$", r"\1", text)
    return text


def strip_md_plain(text: str) -> str:
    """Strip markdown formatting tokens (**bold**, *italic*, `code`) for plain heading titles."""
    t = text.replace("`", "")
    t = re.sub(r"\*\*([^*]+)\*\*", r"\1", t)
    t = re.sub(r"\*([^*]+)\*", r"\1", t)
    return clean_inline_tex(t).strip()


def add_formatted_runs(paragraph, text: str, base_size=13, base_bold=False, base_italic=False):
    """Parse inline **bold**, *italic*, and `code` markdown tokens recursively with ZERO leaked backticks."""
    text = clean_inline_tex(text)
    pattern = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)")
    pos = 0
    for m in pattern.finditer(text):
        if m.start() > pos:
            chunk = text[pos : m.start()].replace("`", "")
            if chunk:
                r = paragraph.add_run(chunk)
                set_run_font(r, size=base_size, bold=base_bold, italic=base_italic)
        tok = m.group(0)
        if tok.startswith("**") and tok.endswith("**"):
            inner = tok[2:-2].replace("`", "")
            r = paragraph.add_run(inner)
            set_run_font(r, size=base_size, bold=True, italic=base_italic)
        elif tok.startswith("*") and tok.endswith("*"):
            inner = tok[1:-1].replace("`", "")
            r = paragraph.add_run(inner)
            set_run_font(r, size=base_size, bold=base_bold, italic=True)
        elif tok.startswith("`") and tok.endswith("`"):
            inner = tok[1:-1].replace("`", "")
            r = paragraph.add_run(inner)
            set_run_font(r, size=base_size, bold=base_bold, italic=base_italic)
        pos = m.end()
    if pos < len(text):
        tail = text[pos:].replace("`", "")
        if tail:
            r = paragraph.add_run(tail)
            set_run_font(r, size=base_size, bold=base_bold, italic=base_italic)


def build_single_hutech_cover(doc: Document):
    """Render one exact HUTECH Khoa CNTT cover page matching [3]_Trang_bia_DACN.doc."""
    # Top Header Table: Logo (left) + BỘ GD&ĐT / TRƯỜNG ĐH CÔNG NGHỆ TP. HCM (right)
    hdr_tbl = doc.add_table(rows=1, cols=2)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(hdr_tbl)
    row = hdr_tbl.rows[0]
    set_row_cant_split(row)

    c_left, c_right = row.cells[0], row.cells[1]
    c_left.width = Cm(5.2)
    c_right.width = Cm(10.8)
    c_left.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    c_right.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_margins(c_left, top=40, bottom=40, left=20, right=40)
    set_cell_margins(c_right, top=40, bottom=40, left=40, right=20)

    logo_path = IMG_DIR / "hutech_logo.png"
    pl = c_left.paragraphs[0]
    pl.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pl.paragraph_format.space_before = Pt(0)
    pl.paragraph_format.space_after = Pt(0)
    pl.paragraph_format.line_spacing = 1.0
    if logo_path.exists():
        pl.add_run().add_picture(str(logo_path), width=Cm(4.8))

    pr1 = c_right.paragraphs[0]
    pr1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pr1.paragraph_format.space_before = Pt(4)
    pr1.paragraph_format.space_after = Pt(2)
    pr1.paragraph_format.line_spacing = 1.2
    r1 = pr1.add_run("BỘ GIÁO DỤC VÀ ĐÀO TẠO")
    set_run_font(r1, size=13, bold=False)

    pr2 = c_right.add_paragraph()
    pr2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pr2.paragraph_format.space_before = Pt(0)
    pr2.paragraph_format.space_after = Pt(0)
    pr2.paragraph_format.line_spacing = 1.2
    r2 = pr2.add_run("TRƯỜNG ĐẠI HỌC CÔNG NGHỆ TP. HCM")
    set_run_font(r2, size=13, bold=True)

    # ĐỒ ÁN CHUYÊN NGÀNH
    p_type = doc.add_paragraph()
    p_type.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_type.paragraph_format.space_before = Pt(72)
    p_type.paragraph_format.space_after = Pt(42)
    p_type.paragraph_format.line_spacing = 1.2
    rt = p_type.add_run("ĐỒ ÁN CHUYÊN NGÀNH")
    set_run_font(rt, size=16, bold=True)

    # TÊN ĐỀ TÀI
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(6)
    p_title.paragraph_format.space_after = Pt(54)
    p_title.paragraph_format.line_spacing = 1.45
    r_title = p_title.add_run(
        "CLASSO – NỀN TẢNG QUẢN LÝ TRƯỜNG HỌC\n"
        "VÀ SỔ LIÊN LẠC ĐIỆN TỬ ĐA TRƯỜNG\n"
        "TÍCH HỢP AI RAG"
    )
    set_run_font(r_title, size=17, bold=True)

    # Ngành & Chuyên ngành (clean borderless 2-col table for exact vertical alignment)
    maj_tbl = doc.add_table(rows=2, cols=2)
    maj_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(maj_tbl)
    maj_data = [
        ("Ngành:", "CÔNG NGHỆ THÔNG TIN"),
        ("Chuyên ngành:", "CÔNG NGHỆ PHẦN MỀM"),
    ]
    for idx, (lbl, val) in enumerate(maj_data):
        mr = maj_tbl.rows[idx]
        set_row_cant_split(mr)
        mr.cells[0].width = Cm(4.2)
        mr.cells[1].width = Cm(9.8)
        set_cell_margins(mr.cells[0], top=45, bottom=45, left=20, right=40)
        set_cell_margins(mr.cells[1], top=45, bottom=45, left=40, right=20)
        p0 = mr.cells[0].paragraphs[0]
        p0.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p0.paragraph_format.space_after = Pt(0)
        p0.paragraph_format.line_spacing = 1.3
        set_run_font(p0.add_run(lbl), size=14, bold=False)

        p1 = mr.cells[1].paragraphs[0]
        p1.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p1.paragraph_format.space_after = Pt(0)
        p1.paragraph_format.line_spacing = 1.3
        set_run_font(p1.add_run(val), size=14, bold=True)

    # Spacer
    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(36)
    p_sp.paragraph_format.space_after = Pt(6)

    # Giảng viên hướng dẫn / Sinh viên thực hiện / MSSV - Lớp
    info_tbl = doc.add_table(rows=3, cols=2)
    info_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(info_tbl)
    info_rows = [
        ("Giảng viên hướng dẫn", ":  ThS. Nguyễn Huy Cường", True),
        ("Sinh viên thực hiện", ":  Lê Trung Kiên", True),
        ("MSSV: 2380601123", "Lớp: 23DTHA6", False),
    ]
    for idx, (col0, col1, val_bold) in enumerate(info_rows):
        ir = info_tbl.rows[idx]
        set_row_cant_split(ir)
        ir.cells[0].width = Cm(5.6)
        ir.cells[1].width = Cm(6.4)
        set_cell_margins(ir.cells[0], top=55, bottom=55, left=20, right=40)
        set_cell_margins(ir.cells[1], top=55, bottom=55, left=40, right=20)

        p0 = ir.cells[0].paragraphs[0]
        p0.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p0.paragraph_format.space_after = Pt(0)
        p0.paragraph_format.line_spacing = 1.3
        set_run_font(p0.add_run(col0), size=14, bold=False)

        p1 = ir.cells[1].paragraphs[0]
        p1.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p1.paragraph_format.space_after = Pt(0)
        p1.paragraph_format.line_spacing = 1.3
        set_run_font(p1.add_run(col1), size=14, bold=val_bold)

    # Bottom City & Year
    p_end = doc.add_paragraph()
    p_end.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_end.paragraph_format.space_before = Pt(96)
    p_end.paragraph_format.space_after = Pt(0)
    p_end.paragraph_format.line_spacing = 1.2
    re_year = p_end.add_run("TP. Hồ Chí Minh, 2026")
    set_run_font(re_year, size=15, bold=False)


def add_front_heading(doc: Document, text: str, page_break_before: bool = False):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(14)
    p.paragraph_format.keep_with_next = True
    if page_break_before:
        p.paragraph_format.page_break_before = True
    r = p.add_run(text)
    set_run_font(r, size=16, bold=True)
    return p


def build_abbreviations_table(doc: Document):
    """Clean 2-column A–Z sorted abbreviations table fitting on 1 page."""
    abbrs = [
        ("ABAC", "Attribute-Based Access Control (Kiểm soát truy cập theo thuộc tính và quan hệ)"),
        ("AI", "Artificial Intelligence (Trí tuệ nhân tạo)"),
        ("API", "Application Programming Interface (Giao diện lập trình ứng dụng)"),
        ("BGDĐT", "Bộ Giáo dục và Đào tạo"),
        ("BGH", "Ban Giám Hiệu"),
        ("CCTV", "Closed-Circuit Television (Hệ thống camera giám sát mạch kín)"),
        ("CSDL", "Cơ sở dữ liệu"),
        ("DTO", "Data Transfer Object (Đối tượng truyền tải dữ liệu)"),
        ("ERD", "Entity-Relationship Diagram (Sơ đồ thực thể liên kết)"),
        ("FCM", "Firebase Cloud Messaging (Dịch vụ thông báo đẩy thiết bị di động)"),
        ("GVCN", "Giáo viên chủ nhiệm"),
        ("HNSW", "Hierarchical Navigable Small World (Chỉ mục tìm kiếm vector gần nhất)"),
        ("HTTP", "Hypertext Transfer Protocol (Giao thức truyền tải siêu văn bản)"),
        ("IoU", "Intersection over Union (Chỉ số chồng lấn khung bao đối tượng)"),
        ("JWT", "JSON Web Token (Chuỗi mã xác thực phiên người dùng)"),
        ("LLM", "Large Language Model (Mô hình ngôn ngữ lớn)"),
        ("NĐ 13", "Nghị định số 13/2023/NĐ-CP của Chính phủ về bảo vệ dữ liệu cá nhân"),
        ("ORM", "Object-Relational Mapping (Ánh xạ đối tượng – quan hệ)"),
        ("PII", "Personally Identifiable Information (Dữ liệu định danh cá nhân)"),
        ("RAG", "Retrieval-Augmented Generation (Tăng cường truy xuất tạo sinh)"),
        ("RBAC", "Role-Based Access Control (Kiểm soát truy cập theo vai trò)"),
        ("REST", "Representational State Transfer (Kiến trúc dịch vụ web trạng thái)"),
        ("SaaS", "Software as a Service (Phần mềm dạng dịch vụ)"),
        ("TT27", "Thông tư số 27/2020/TT-BGDĐT quy định đánh giá học sinh tiểu học"),
        ("UML", "Unified Modeling Language (Ngôn ngữ mô hình hóa thống nhất)"),
        ("VLM", "Vision-Language Model (Mô hình ngôn ngữ thị giác đa phương thức)"),
    ]

    tbl = doc.add_table(rows=len(abbrs) + 1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="BFBFBF", sz="4")
    widths = [Cm(3.2), Cm(12.8)]

    headers = ["Chữ viết tắt", "Giải thích đầy đủ"]
    set_row_header(tbl.rows[0])
    set_row_cant_split(tbl.rows[0])
    for j, htxt in enumerate(headers):
        cell = tbl.rows[0].cells[j]
        cell.width = widths[j]
        set_cell_shading(cell, "E8EEF5")
        set_cell_margins(cell, top=55, bottom=55, left=90, right=90)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if j == 0 else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.first_line_indent = Cm(0)
        set_run_font(p.add_run(htxt), size=11.5, bold=True)

    for idx, (k, v) in enumerate(abbrs, start=1):
        row = tbl.rows[idx]
        set_row_cant_split(row)
        for j, val in enumerate([k, v]):
            cell = row.cells[j]
            cell.width = widths[j]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=36, bottom=36, left=90, right=90)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if j == 0 else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.1
            p.paragraph_format.first_line_indent = Cm(0)
            set_run_font(p.add_run(val), size=11, bold=(j == 0))


def build_front_matter(doc: Document):
    # ============================================================
    # SECTION 1: Trang bìa chính + Trang phụ bìa (HUTECH double border, NO page numbers)
    # ============================================================
    sec_cover = doc.sections[0]
    configure_section_margins(sec_cover, top_cm=2.0, bottom_cm=2.0, left_cm=3.0, right_cm=2.0)
    set_cover_page_borders(sec_cover)

    build_single_hutech_cover(doc)
    doc.add_page_break()
    build_single_hutech_cover(doc)

    # ============================================================
    # SECTION 2: Front Matter (NO border, NO page numbers, exact HUTECH order)
    # ============================================================
    sec_front = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section_margins(sec_front)
    remove_page_borders(sec_front)
    sec_front.footer.is_linked_to_previous = False
    sec_front.header.is_linked_to_previous = False

    # 1. LỜI CAM ĐOAN (cleanly fits 1 page with signature!)
    add_front_heading(doc, "LỜI CAM ĐOAN")
    pledge_paras = [
        "Em xin cam đoan đề tài Đồ án Chuyên ngành “Classo – Nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tích hợp AI RAG” là công trình nghiên cứu, thiết kế và lập trình thực nghiệm do chính em – sinh viên Lê Trung Kiên (MSSV: 2380601123, Lớp: 23DTHA6) thực hiện dưới sự hướng dẫn trực tiếp của ThS. Nguyễn Huy Cường.",
        "Toàn bộ số liệu, kịch bản kiểm thử tự động, ảnh chụp màn hình và các giải pháp kỹ thuật trình bày trong báo cáo đều được tổng hợp trung thực từ mã nguồn thực tế của hệ thống. Báo cáo tuân thủ nghiêm ngặt quy định về liêm chính học thuật và cam kết tỷ lệ trùng lặp nội dung không vượt quá 20% theo quy định của Khoa Công nghệ Thông tin – Trường Đại học Công nghệ TP. Hồ Chí Minh (HUTECH).",
        "Mọi tài liệu lý thuyết, văn bản pháp quy, thư viện mã nguồn mở và bài báo khoa học tham khảo đều được trích dẫn đầy đủ và minh bạch tại mục Tài liệu tham khảo. Em xin hoàn toàn chịu trách nhiệm trước Hội đồng đánh giá và Nhà trường về tính trung thực của báo cáo này.",
    ]
    for txt in pledge_paras:
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(1.0)
        p.paragraph_format.space_after = Pt(8)
        set_run_font(p.add_run(txt), size=13)

    p_dt = doc.add_paragraph()
    p_dt.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_dt.paragraph_format.space_before = Pt(18)
    p_dt.paragraph_format.space_after = Pt(4)
    p_dt.paragraph_format.keep_with_next = True
    set_run_font(p_dt.add_run("TP. Hồ Chí Minh, ngày ... tháng ... năm 2026"), size=13, italic=True)

    p_sv = doc.add_paragraph()
    p_sv.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_sv.paragraph_format.right_indent = Cm(1.4)
    p_sv.paragraph_format.space_after = Pt(42)
    p_sv.paragraph_format.keep_with_next = True
    set_run_font(p_sv.add_run("Sinh viên thực hiện"), size=13, bold=True)

    p_nm = doc.add_paragraph()
    p_nm.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_nm.paragraph_format.right_indent = Cm(1.7)
    set_run_font(p_nm.add_run("Lê Trung Kiên"), size=13, bold=True)

    # 2. LỜI CẢM ƠN
    add_front_heading(doc, "LỜI CẢM ƠN", page_break_before=True)
    thanks_paras = [
        "Lời đầu tiên, em xin gửi lời cảm ơn chân thành và sâu sắc nhất đến ThS. Nguyễn Huy Cường, người đã trực tiếp hướng dẫn, định hướng chuyên môn và đồng hành cùng em trong suốt quá trình thực hiện Đồ án Chuyên ngành.",
        "Nhờ những góp ý sát sao của Thầy về kiến trúc phần mềm, chuẩn hóa cơ sở dữ liệu đa trường, quy trình phát triển sản phẩm và đảm bảo an toàn dữ liệu trẻ em, em đã từng bước giải quyết thành công các bài toán kỹ thuật phức tạp gồm cách ly đa trường, đồng bộ thời gian thực, giám sát an toàn học đường bằng AI thị giác máy tính 2 tầng và tích hợp Trợ lý AI RAG có kiểm soát quyền truy cập.",
        "Mặc dù em đã nỗ lực nghiên cứu, cài đặt và kiểm thử kỹ lưỡng trên cả nền tảng Web, Mobile và dịch vụ AI, nhưng do giới hạn về thời gian và kinh nghiệm thực tiễn, đồ án khó tránh khỏi những thiếu sót nhất định. Em rất mong nhận được các ý kiến nhận xét, đóng góp quý báu từ quý Thầy Cô để tiếp tục hoàn thiện hệ thống.",
        "Một lần nữa, em xin bày tỏ lòng biết ơn sâu sắc đến Thầy và quý Thầy Cô Khoa Công nghệ Thông tin – Trường Đại học Công nghệ TP. Hồ Chí Minh. Kính chúc quý Thầy Cô luôn dồi dào sức khỏe và gặt hái nhiều thành công trong sự nghiệp giảng dạy và nghiên cứu.",
    ]
    for txt in thanks_paras:
        tp = doc.add_paragraph()
        tp.paragraph_format.first_line_indent = Cm(1.0)
        tp.paragraph_format.space_after = Pt(8)
        set_run_font(tp.add_run(txt), size=13)

    # 3. NHẬN XÉT & ĐÁNH GIÁ CỦA GIẢNG VIÊN HƯỚNG DẪN (clean single-line dotted rows, NEVER wraps!)
    add_front_heading(doc, "NHẬN XÉT & ĐÁNH GIÁ CỦA GIẢNG VIÊN HƯỚNG DẪN", page_break_before=True)
    intro_r = doc.add_paragraph()
    intro_r.paragraph_format.first_line_indent = Cm(0)
    intro_r.paragraph_format.space_after = Pt(8)
    set_run_font(
        intro_r.add_run("Qua quá trình học tập và thực hiện đồ án, Giảng viên hướng dẫn có một số nhận xét, đánh giá như sau:"),
        size=13,
    )

    sections_review = [
        ("1. Quá trình học tập và thực hiện đồ án:", 3),
        ("2. Chất lượng báo cáo và sản phẩm phần mềm:", 3),
        ("3. Đánh giá chung:", 2),
    ]
    for title_r, num_lines in sections_review:
        p_sec = doc.add_paragraph()
        p_sec.paragraph_format.first_line_indent = Cm(0)
        p_sec.paragraph_format.space_before = Pt(4)
        p_sec.paragraph_format.space_after = Pt(2)
        set_run_font(p_sec.add_run(title_r), size=13, bold=True)

        ltbl = doc.add_table(rows=num_lines, cols=1)
        ltbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        remove_table_borders(ltbl)
        for li in range(num_lines):
            cell = ltbl.rows[li].cells[0]
            cell.width = Cm(PRINT_WIDTH_CM)
            set_cell_bottom_dotted(cell)
            set_cell_margins(cell, top=20, bottom=20, left=0, right=0)
            lp = cell.paragraphs[0]
            lp.paragraph_format.space_before = Pt(0)
            lp.paragraph_format.space_after = Pt(0)
            lp.paragraph_format.line_spacing = 1.6
            set_run_font(lp.add_run(" "), size=12)

    p_kq = doc.add_paragraph()
    p_kq.paragraph_format.first_line_indent = Cm(0)
    p_kq.paragraph_format.space_before = Pt(12)
    p_kq.paragraph_format.space_after = Pt(4)
    set_run_font(p_kq.add_run("Kết quả đạt được: "), size=13, bold=True)
    set_run_font(p_kq.add_run("......................................................................................................"), size=13)

    p_sc = doc.add_paragraph()
    p_sc.paragraph_format.first_line_indent = Cm(0)
    p_sc.paragraph_format.space_after = Pt(16)
    set_run_font(p_sc.add_run("Điểm đánh giá việc thực hiện đồ án: "), size=13, bold=True)
    set_run_font(p_sc.add_run("................ / 10"), size=13)

    p_date = doc.add_paragraph()
    p_date.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_date.paragraph_format.space_after = Pt(4)
    p_date.paragraph_format.keep_with_next = True
    set_run_font(p_date.add_run("TP. Hồ Chí Minh, ngày ... tháng ... năm 2026"), size=13, italic=True)

    p_sign = doc.add_paragraph()
    p_sign.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_sign.paragraph_format.right_indent = Cm(1.0)
    p_sign.paragraph_format.space_after = Pt(42)
    p_sign.paragraph_format.keep_with_next = True
    set_run_font(p_sign.add_run("GIẢNG VIÊN HƯỚNG DẪN"), size=13, bold=True)

    p_gvhd = doc.add_paragraph()
    p_gvhd.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_gvhd.paragraph_format.right_indent = Cm(1.1)
    set_run_font(p_gvhd.add_run("ThS. Nguyễn Huy Cường"), size=13, bold=True)

    # 4. MỤC LỤC (Auto-updating TOC field — will be refreshed via Word COM!)
    add_front_heading(doc, "MỤC LỤC", page_break_before=True)
    toc_p = doc.add_paragraph()
    toc_p.paragraph_format.first_line_indent = Cm(0)
    toc_p.paragraph_format.line_spacing = 1.3
    add_field(
        toc_p,
        'TOC \\o "1-3" \\h \\z \\u',
        "[Mục lục tự động — nhấn F9 trong Microsoft Word để cập nhật]",
    )

    # 5. DANH MỤC CÁC KÝ HIỆU, CÁC CHỮ VIẾT TẮT (Compact A–Z 2-column table on 1 page)
    add_front_heading(doc, "DANH MỤC CÁC KÝ HIỆU, CÁC CHỮ VIẾT TẮT", page_break_before=True)
    build_abbreviations_table(doc)

    # 6. DANH MỤC CÁC BẢNG (HUTECH order: Tables BEFORE Figures!)
    add_front_heading(doc, "DANH MỤC CÁC BẢNG", page_break_before=True)
    lot_p = doc.add_paragraph()
    lot_p.paragraph_format.first_line_indent = Cm(0)
    lot_p.paragraph_format.line_spacing = 1.3
    add_field(
        lot_p,
        'TOC \\h \\z \\t "TableCaption,1"',
        "[Danh mục các bảng tự động — nhấn F9 trong Microsoft Word để cập nhật]",
    )

    # 7. DANH MỤC CÁC HÌNH VẼ, ĐỒ THỊ
    add_front_heading(doc, "DANH MỤC CÁC HÌNH VẼ, ĐỒ THỊ", page_break_before=True)
    lof_p = doc.add_paragraph()
    lof_p.paragraph_format.first_line_indent = Cm(0)
    lof_p.paragraph_format.line_spacing = 1.3
    add_field(
        lof_p,
        'TOC \\h \\z \\t "FigureCaption,1"',
        "[Danh mục các hình vẽ tự động — nhấn F9 trong Microsoft Word để cập nhật]",
    )


def start_numbered_section(doc: Document):
    """Section 3: Main Body + Appendix, starting at Page 1 with centered bottom page number."""
    sec = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section_margins(sec)
    remove_page_borders(sec)
    sec.footer.is_linked_to_previous = False
    sec.header.is_linked_to_previous = False

    sectPr = sec._sectPr
    pgNumType = OxmlElement("w:pgNumType")
    pgNumType.set(qn("w:start"), "1")
    sectPr.append(pgNumType)

    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_before = Pt(0)
    fp.paragraph_format.space_after = Pt(0)
    add_field(fp, "PAGE")


def add_table_from_md(doc: Document, md_lines: list[str], compact: bool = False):
    rows = []
    for idx, line in enumerate(md_lines):
        stripped = line.strip().strip("|")
        cells = [c.strip() for c in stripped.split("|")]
        if idx == 1 and all(re.match(r"^:?-{2,}:?$", c) for c in cells):
            continue
        rows.append(cells)

    if not rows:
        return

    num_cols = max(len(r) for r in rows)
    tbl = doc.add_table(rows=len(rows), cols=num_cols)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="BFBFBF", sz="4")

    # Smart column widths summing to PRINT_WIDTH_CM = 16.0 cm
    if num_cols == 4 and rows[0][0].startswith("Tên trường"):
        widths = [Cm(3.5), Cm(2.8), Cm(3.3), Cm(6.4)]
    elif num_cols == 4 and rows[0][0].startswith("Phân nhóm"):
        widths = [Cm(3.4), Cm(1.4), Cm(6.0), Cm(5.2)]
    elif num_cols == 4 and rows[0][0].startswith("Nhóm API"):
        widths = [Cm(3.1), Cm(1.5), Cm(6.8), Cm(4.6)]
    elif num_cols == 4:
        widths = [Cm(3.5), Cm(2.5), Cm(5.4), Cm(4.6)]
    elif num_cols == 3:
        widths = [Cm(4.5), Cm(4.5), Cm(7.0)]
    else:
        w = PRINT_WIDTH_CM / num_cols
        widths = [Cm(w)] * num_cols

    font_sz = 10.0 if compact else 11.0
    pad_v = 32 if compact else 50

    for r_idx, r_data in enumerate(rows):
        row = tbl.rows[r_idx]
        set_row_cant_split(row)
        if r_idx == 0:
            set_row_header(row)
        for c_idx in range(num_cols):
            val = r_data[c_idx] if c_idx < len(r_data) else ""
            cell = row.cells[c_idx]
            cell.width = widths[c_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=pad_v, bottom=pad_v, left=75, right=75)
            if r_idx == 0:
                set_cell_shading(cell, "E8EEF5")
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.12
            p.paragraph_format.first_line_indent = Cm(0)
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            if r_idx == 0:
                p.paragraph_format.keep_with_next = True
            add_formatted_runs(p, val, base_size=font_sz, base_bold=(r_idx == 0))

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(3 if compact else 5)
    spacer.paragraph_format.line_spacing = 1.0


def add_centered_picture(doc: Document, img_path: Path, max_w_cm: float = 15.6, max_h_cm: float = 12.5):
    with PilImage.open(img_path) as im:
        w_px, h_px = im.size
    ratio = h_px / max(1, w_px)
    target_w = max_w_cm
    target_h = target_w * ratio
    if target_h > max_h_cm:
        target_h = max_h_cm
        target_w = target_h / max(0.01, ratio)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    run = p.add_run()
    run.add_picture(str(img_path), width=Cm(round(target_w, 2)))


def add_mermaid_box(doc: Document, code_lines: list[str]):
    DIAGRAM_COUNTER[0] += 1
    img_path = IMG_DIR / f"diagram_{DIAGRAM_COUNTER[0]:02d}.png"
    if img_path.exists() and img_path.stat().st_size > 1000:
        add_centered_picture(doc, img_path, max_w_cm=15.8, max_h_cm=18.0)
        return

    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="94A3B8", sz="6", val="single")
    cell = tbl.rows[0].cells[0]
    cell.width = Cm(PRINT_WIDTH_CM)
    set_cell_shading(cell, "F8FAFC")
    p1 = cell.paragraphs[0]
    p1.add_run("\n".join(code_lines))


def add_screenshot_box(doc: Document, title_line: str):
    """Support explicit > **[IMG:fig_3_6.png | Hình 3.8: ...]** syntax."""
    m = re.search(r"IMG:([^\s|\]]+)\s*\|\s*([^\]]+)", title_line)
    if m:
        fname = m.group(1).strip()
        caption_text = strip_md_plain(m.group(2))
        img_path = IMG_DIR / fname
    else:
        m2 = re.search(r"Chèn\s+(Hình\s+([\d\.]+[a-z]?):\s*[^\]]+)", title_line)
        caption_text = strip_md_plain(m2.group(1) if m2 else title_line.strip("[] "))
        fig_num = m2.group(2).replace(".", "_") if m2 else ""
        img_path = IMG_DIR / f"fig_{fig_num}.png" if fig_num else None

    if img_path and img_path.exists() and img_path.stat().st_size > 1000:
        # Keep screenshots crisp and balanced (~12.8cm wide x <= 7.8cm tall so 2 fit comfortably per page)
        add_centered_picture(doc, img_path, max_w_cm=12.8, max_h_cm=7.8)
        cap = doc.add_paragraph(caption_text, style="FigureCaption")
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        return

    raise FileNotFoundError(f"Missing report image: {img_path} for line: {title_line}")


def add_formula_paragraph(doc: Document, formula_text: str):
    """Render display equation inside a borderless 2-col table:
    - Left column (13.8 cm): Centered italic equation (NEVER justified!)
    - Right column (2.2 cm): Right-aligned equation number like (2.1)
    """
    clean = formula_text.strip().strip("$").strip()
    eq_num = ""
    m_eq = re.search(r"\\eqno\s*(\([^)]+\))\s*$", clean)
    if m_eq:
        eq_num = m_eq.group(1).strip()
        clean = clean[: m_eq.start()].strip()

    # Convert LaTeX math constructs to crisp readable Unicode typography
    replacements = [
        (r"\max_{j \in \{7,8,9,10\}}", "max_{j ∈ {7,8,9,10}}"),
        (r"\frac{\sqrt{(\Delta x_j - \Delta c_x)^2 + (\Delta y_j - \Delta c_y)^2}}{S_{torso} \cdot \Delta t}",
         "√((Δx_j − Δc_x)² + (Δy_j − Δc_y)²) / (S_torso · Δt)"),
        (r"\frac{\sqrt{(c_{x,A} - c_{x,B})^2 + (c_{y,A} - c_{y,B})^2}}{\frac{1}{2}(S_{torso,A} + S_{torso,B})}",
         "√((c_{x,A} − c_{x,B})² + (c_{y,A} − c_{y,B})²) / (0,5 · (S_{torso,A} + S_{torso,B}))"),
        (r"v_{arm}(t)", "v_arm(t)"),
        (r"d_{norm}(A, B)", "d_norm(A, B)"),
        (r"d_{cos}(e_c,\; e_q)", "d_cos(e_c, e_q)"),
        (r"\times", "×"),
        (r"\;", " "),
        (r"\cdot", "·"),
    ]
    for k, v in replacements:
        clean = clean.replace(k, v)

    tbl = doc.add_table(rows=1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(tbl)
    row = tbl.rows[0]
    set_row_cant_split(row)

    c0, c1 = row.cells[0], row.cells[1]
    c0.width = Cm(13.8)
    c1.width = Cm(2.2)
    c0.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    c1.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_margins(c0, top=40, bottom=40, left=40, right=40)
    set_cell_margins(c1, top=40, bottom=40, left=20, right=20)

    p0 = c0.paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p0.paragraph_format.first_line_indent = Cm(0)
    p0.paragraph_format.space_before = Pt(2)
    p0.paragraph_format.space_after = Pt(2)
    p0.paragraph_format.line_spacing = 1.2
    set_run_font(p0.add_run(clean), size=12.5, italic=True)

    p1 = c1.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p1.paragraph_format.first_line_indent = Cm(0)
    p1.paragraph_format.space_before = Pt(2)
    p1.paragraph_format.space_after = Pt(2)
    p1.paragraph_format.line_spacing = 1.2
    if eq_num:
        set_run_font(p1.add_run(eq_num), size=13, bold=False)

    sp = doc.add_paragraph()
    sp.paragraph_format.space_before = Pt(0)
    sp.paragraph_format.space_after = Pt(4)
    sp.paragraph_format.line_spacing = 1.0


def render_markdown_body(doc: Document, md_text: str, first_h1_no_break=False, compact_tables=False, is_appendix=False):
    lines = md_text.splitlines()
    i = 0
    n = len(lines)
    h1_seen = False

    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped or stripped == "---":
            i += 1
            continue

        # Code block (Mermaid)
        if stripped.startswith("```"):
            code_lines = []
            i += 1
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1
            add_mermaid_box(doc, code_lines)
            continue

        # Display math $$ ... $$
        if stripped.startswith("$$") and stripped.endswith("$$"):
            add_formula_paragraph(doc, stripped)
            i += 1
            continue

        # Screenshot blockquote
        if stripped.startswith(">") and ("IMG:" in stripped or "Chèn Hình" in stripped):
            title_line = stripped.lstrip("> ").strip()
            if i + 1 < n and lines[i + 1].strip().startswith(">"):
                i += 1
            add_screenshot_box(doc, title_line)
            i += 1
            continue

        # Markdown Table
        if stripped.startswith("|") and stripped.endswith("|"):
            tbl_lines = []
            while i < n and lines[i].strip().startswith("|") and lines[i].strip().endswith("|"):
                tbl_lines.append(lines[i])
                i += 1
            add_table_from_md(doc, tbl_lines, compact=compact_tables)
            continue

        # Headings — strip all markdown/backticks cleanly!
        if stripped.startswith("# "):
            title = strip_md_plain(stripped[2:])
            p = doc.add_paragraph(title, style="Heading 1")
            if h1_seen or not first_h1_no_break:
                p.paragraph_format.page_break_before = True
            h1_seen = True
            i += 1
            continue

        if stripped.startswith("## "):
            title = strip_md_plain(stripped[3:])
            doc.add_paragraph(title, style="Heading 2")
            i += 1
            continue

        if stripped.startswith("### "):
            title = strip_md_plain(stripped[4:])
            doc.add_paragraph(title, style="Heading 3")
            i += 1
            continue

        if stripped.startswith("#### "):
            title = strip_md_plain(stripped[5:])
            if title.startswith("Bảng "):
                # Appendix tables don't need to clutter List of Tables (or use compact Bold para)
                if is_appendix:
                    p = doc.add_paragraph()
                    p.paragraph_format.first_line_indent = Cm(0)
                    p.paragraph_format.space_before = Pt(6)
                    p.paragraph_format.space_after = Pt(2)
                    p.paragraph_format.line_spacing = 1.2
                    p.paragraph_format.keep_with_next = True
                    set_run_font(p.add_run(title), size=11.5, bold=True)
                else:
                    p = doc.add_paragraph(style="TableCaption")
                    set_run_font(p.add_run(title), size=12, bold=True)
            else:
                doc.add_paragraph(title, style="Heading 4")
            i += 1
            continue

        # Figure caption (*Hình x.y: ...*)
        if re.match(r"^\*Hình\s+[\d\.]+:.*\*$", stripped):
            cap_text = strip_md_plain(stripped)
            doc.add_paragraph(cap_text, style="FigureCaption")
            i += 1
            continue

        # Bullet list (including nested 2-space bullets)
        if re.match(r"^\s*-\s+", line):
            indent_level = len(line) - len(line.lstrip())
            content = line.lstrip()[2:].strip()
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.line_spacing = 1.5
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.5)
            p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            if indent_level >= 2:
                p.paragraph_format.left_indent = Cm(1.4)
            add_formatted_runs(p, content, base_size=13)
            i += 1
            continue

        # Numbered list (1. ...)
        m_num = re.match(r"^(\d+\.)\s+(.*)$", stripped)
        if m_num:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.75)
            p.paragraph_format.first_line_indent = Cm(-0.75)
            p.paragraph_format.space_after = Pt(4)
            add_formatted_runs(p, f"**{m_num.group(1)}** {m_num.group(2)}", base_size=13)
            i += 1
            continue

        # References ([1] ...)
        if re.match(r"^\[\d+\]\s+", stripped):
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.95)
            p.paragraph_format.first_line_indent = Cm(-0.95)
            p.paragraph_format.space_after = Pt(3.5)
            p.paragraph_format.line_spacing = 1.2
            add_formatted_runs(p, stripped, base_size=12.0)
            i += 1
            continue

        # Normal paragraph
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(1.0)
        add_formatted_runs(p, stripped, base_size=13)
        i += 1


def main():
    DIAGRAM_COUNTER[0] = 0
    doc = Document()
    configure_styles(doc)
    enable_update_fields_on_open(doc)

    # Section 1 (Cover + Trang phụ bìa with double border) & Section 2 (Front Matter)
    build_front_matter(doc)

    # Section 3 (Main Body: Chương 1 -> Chương 4 -> Tài liệu tham khảo -> Phụ lục A, Page 1+)
    start_numbered_section(doc)

    part1 = (BASE_DIR / "01-mo-dau-chuong-1.md").read_text(encoding="utf-8")
    part2 = (BASE_DIR / "02-chuong-2.md").read_text(encoding="utf-8")
    part3 = (BASE_DIR / "03-chuong-3.md").read_text(encoding="utf-8")
    part4 = (BASE_DIR / "04-chuong-4-tltk.md").read_text(encoding="utf-8")
    part5 = (BASE_DIR / "05-phu-luc.md").read_text(encoding="utf-8")

    render_markdown_body(doc, part1, first_h1_no_break=True)
    render_markdown_body(doc, part2, first_h1_no_break=False)
    render_markdown_body(doc, part3, first_h1_no_break=False)
    render_markdown_body(doc, part4, first_h1_no_break=False)
    render_markdown_body(doc, part5, first_h1_no_break=False, compact_tables=True, is_appendix=True)

    doc.save(str(OUTPUT_PATH))
    doc.save(str(FINAL_OUTPUT_PATH))
    print(f"Generated successfully: {OUTPUT_PATH} ({OUTPUT_PATH.stat().st_size:,} bytes)")
    print(f"Generated FINAL copy : {FINAL_OUTPUT_PATH} ({FINAL_OUTPUT_PATH.stat().st_size:,} bytes)")
    print(f"Total diagrams embedded: {DIAGRAM_COUNTER[0]}")


if __name__ == "__main__":
    main()
