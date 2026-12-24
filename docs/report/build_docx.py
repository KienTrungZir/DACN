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


def set_cell_shading(cell, fill_hex: str):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, left=110, right=110):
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


def set_row_cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:cantSplit"))


def set_row_header(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))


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


def configure_section_margins(section):
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(3.5)
    section.right_margin = Cm(2.0)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)


def configure_styles(doc: Document):
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(13)
    normal.font.color.rgb = RGBColor(0, 0, 0)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    normal.paragraph_format.line_spacing = 1.5
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    for level, size, bold, italic, align, sb, sa in [
        ("Heading 1", 15, True, False, WD_ALIGN_PARAGRAPH.CENTER, 12, 12),
        ("Heading 2", 14, True, False, WD_ALIGN_PARAGRAPH.LEFT, 12, 6),
        ("Heading 3", 13, True, True, WD_ALIGN_PARAGRAPH.LEFT, 8, 4),
        ("Heading 4", 13, True, False, WD_ALIGN_PARAGRAPH.LEFT, 6, 3),
    ]:
        st = doc.styles[level]
        st.font.name = "Times New Roman"
        st.font.size = Pt(size)
        st.font.bold = bold
        st.font.italic = italic
        st.font.color.rgb = RGBColor(0, 0, 0)
        st._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
        st.paragraph_format.line_spacing = 1.5
        st.paragraph_format.alignment = align
        st.paragraph_format.space_before = Pt(sb)
        st.paragraph_format.space_after = Pt(sa)
        st.paragraph_format.first_line_indent = Cm(0)
        st.paragraph_format.keep_with_next = True

    # Custom caption styles for auto-updating List of Figures & List of Tables
    for style_name, align, bold, italic, sb, sa, keep_next in [
        ("FigureCaption", WD_ALIGN_PARAGRAPH.CENTER, False, True, 4, 10, False),
        ("TableCaption", WD_ALIGN_PARAGRAPH.LEFT, True, False, 8, 4, True),
    ]:
        st = doc.styles.add_style(style_name, 1)  # WD_STYLE_TYPE.PARAGRAPH = 1
        st.font.name = "Times New Roman"
        st.font.size = Pt(12)
        st.font.bold = bold
        st.font.italic = italic
        st.font.color.rgb = RGBColor(0, 0, 0)
        st.paragraph_format.line_spacing = 1.25
        st.paragraph_format.alignment = align
        st.paragraph_format.space_before = Pt(sb)
        st.paragraph_format.space_after = Pt(sa)
        st.paragraph_format.first_line_indent = Cm(0)
        st.paragraph_format.keep_with_next = keep_next


def add_formatted_runs(paragraph, text: str, base_size=13, base_bold=False, base_italic=False):
    """Parse inline **bold**, *italic*, and `code` markdown tokens into Word runs."""
    pattern = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)")
    pos = 0
    for m in pattern.finditer(text):
        if m.start() > pos:
            r = paragraph.add_run(text[pos : m.start()])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.bold = base_bold
            r.italic = base_italic
        tok = m.group(0)
        if tok.startswith("**") and tok.endswith("**"):
            r = paragraph.add_run(tok[2:-2])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.bold = True
            r.italic = base_italic
        elif tok.startswith("*") and tok.endswith("*"):
            r = paragraph.add_run(tok[1:-1])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.bold = base_bold
            r.italic = True
        elif tok.startswith("`") and tok.endswith("`"):
            r = paragraph.add_run(tok[1:-1])
            r.font.name = "Times New Roman"
            r.font.size = Pt(base_size)
            r.bold = base_bold
            r.italic = base_italic
        pos = m.end()
    if pos < len(text):
        r = paragraph.add_run(text[pos:])
        r.font.name = "Times New Roman"
        r.font.size = Pt(base_size)
        r.bold = base_bold
        r.italic = base_italic


def build_cover_page(doc: Document):
    p1 = doc.add_paragraph()
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p1.paragraph_format.space_after = Pt(2)
    r = p1.add_run("BỘ GIÁO DỤC VÀ ĐÀO TẠO")
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)

    p2 = doc.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_after = Pt(36)
    r = p2.add_run("TRƯỜNG ĐẠI HỌC CÔNG NGHỆ TP. HỒ CHÍ MINH")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.bold = True

    p3 = doc.add_paragraph()
    p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p3.paragraph_format.space_before = Pt(24)
    p3.paragraph_format.space_after = Pt(24)
    r = p3.add_run("BÁO CÁO ĐỒ ÁN CHUYÊN NGÀNH")
    r.font.name = "Times New Roman"
    r.font.size = Pt(18)
    r.bold = True

    p4 = doc.add_paragraph()
    p4.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p4.paragraph_format.space_before = Pt(12)
    p4.paragraph_format.space_after = Pt(48)
    r = p4.add_run(
        "CLASSO – NỀN TẢNG QUẢN LÝ TRƯỜNG HỌC VÀ SỔ LIÊN LẠC ĐIỆN TỬ\n"
        "ĐA TRƯỜNG TÍCH HỢP AI RAG"
    )
    r.font.name = "Times New Roman"
    r.font.size = Pt(16)
    r.bold = True

    p5 = doc.add_paragraph()
    p5.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p5.paragraph_format.space_after = Pt(18)
    r1 = p5.add_run("Ngành: ")
    r1.font.name = "Times New Roman"
    r1.font.size = Pt(13)
    r2 = p5.add_run("CÔNG NGHỆ THÔNG TIN")
    r2.font.name = "Times New Roman"
    r2.font.size = Pt(13)
    r2.bold = True

    p6 = doc.add_paragraph()
    p6.paragraph_format.left_indent = Cm(2.0)
    p6.paragraph_format.space_after = Pt(8)
    r1 = p6.add_run("Giảng viên hướng dẫn: ")
    r1.font.name = "Times New Roman"
    r1.font.size = Pt(13)
    r2 = p6.add_run("ThS. Nguyễn Huy Cường")
    r2.font.name = "Times New Roman"
    r2.font.size = Pt(13)
    r2.bold = True

    p7 = doc.add_paragraph()
    p7.paragraph_format.left_indent = Cm(2.0)
    p7.paragraph_format.space_after = Pt(6)
    r = p7.add_run("Sinh viên thực hiện:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)

    tbl = doc.add_table(rows=2, cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(tbl)
    rows_data = [
        ("Họ và tên", "Lớp", "MSSV"),
        ("Lê Trung Kiên", "23DTHA6", "2380601123"),
    ]
    col_widths = [Cm(5.8), Cm(3.2), Cm(3.8)]
    for i, rdata in enumerate(rows_data):
        row = tbl.rows[i]
        for j, val in enumerate(rdata):
            cell = row.cells[j]
            cell.width = col_widths[j]
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.3
            run = p.add_run(val)
            run.font.name = "Times New Roman"
            run.font.size = Pt(13)
            if i == 0:
                run.bold = True

    p_end = doc.add_paragraph()
    p_end.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_end.paragraph_format.space_before = Pt(72)
    r = p_end.add_run("TP. Hồ Chí Minh, 2026")
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)


def build_front_matter(doc: Document):
    # 1. Cover page
    build_cover_page(doc)

    # 2. Lời cảm ơn
    doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(12)
    r = p.add_run("LỜI CẢM ƠN")
    r.font.name = "Times New Roman"
    r.font.size = Pt(15)
    r.bold = True

    thanks_paras = [
        "Lời đầu tiên, em xin gửi lời cảm ơn chân thành và sâu sắc nhất đến ThS. Nguyễn Huy Cường, người đã trực tiếp hướng dẫn, góp ý và đồng hành cùng em trong suốt quá trình thực hiện Đồ án Chuyên ngành.",
        "Nhờ những định hướng kịp thời về kiến trúc phần mềm, thiết kế cơ sở dữ liệu và quy trình phát triển ứng dụng thực tế từ Thầy, em đã từng bước giải quyết được các bài toán phức tạp về cách ly dữ liệu đa trường, bảo vệ dữ liệu học sinh, đồng bộ thời gian thực, giám sát an toàn AI thị giác máy tính và tích hợp trí tuệ nhân tạo có kiểm soát vào hệ thống giáo dục.",
        "Mặc dù em đã nỗ lực nghiên cứu, cài đặt và kiểm thử kỹ lưỡng, nhưng do giới hạn về thời gian và kinh nghiệm thực tiễn, đồ án khó tránh khỏi những thiếu sót nhất định. Em rất mong tiếp tục nhận được các ý kiến nhận xét, đóng góp quý báu từ quý Thầy Cô để sản phẩm ngày càng hoàn thiện hơn.",
        "Một lần nữa, em xin bày tỏ lòng biết ơn sâu sắc đến Thầy và quý Thầy Cô Khoa Công nghệ Thông tin – Trường Đại học Công nghệ TP. Hồ Chí Minh. Kính chúc quý Thầy Cô luôn dồi dào sức khỏe và đạt nhiều thành công trong sự nghiệp giảng dạy và nghiên cứu.",
    ]
    for txt in thanks_paras:
        tp = doc.add_paragraph(txt)
        tp.paragraph_format.first_line_indent = Cm(1.0)

    # 3. Nhận xét & Đánh giá của GVHD
    doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(14)
    r = p.add_run("NHẬN XÉT & ĐÁNH GIÁ CỦA GIẢNG VIÊN HƯỚNG DẪN")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.bold = True

    review_lines = [
        "Qua quá trình học tập và thực hiện đồ án, Giảng viên hướng dẫn có một số nhận xét, đánh giá như sau:",
        "1/- Quá trình học tập và thực hiện đồ án:",
        "...........................................................................................................................................",
        "...........................................................................................................................................",
        "...........................................................................................................................................",
        "2/- Chất lượng báo cáo và sản phẩm phần mềm:",
        "...........................................................................................................................................",
        "...........................................................................................................................................",
        "...........................................................................................................................................",
        "3/- Đánh giá chung:",
        "...........................................................................................................................................",
        "...........................................................................................................................................",
        "Kết quả đạt được:",
        "Điểm đánh giá việc thực hiện báo cáo: ............ / 10",
    ]
    for line in review_lines:
        rp = doc.add_paragraph(line)
        rp.paragraph_format.first_line_indent = Cm(0)
        rp.paragraph_format.space_after = Pt(6)

    p_date = doc.add_paragraph("TP. Hồ Chí Minh, ngày ... tháng ... năm 2026")
    p_date.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_date.runs[0].italic = True
    p_date.paragraph_format.space_before = Pt(12)
    p_date.paragraph_format.space_after = Pt(4)

    p_sign = doc.add_paragraph("GIẢNG VIÊN HƯỚNG DẪN")
    p_sign.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_sign.paragraph_format.right_indent = Cm(1.2)
    p_sign.runs[0].bold = True
    p_sign.paragraph_format.space_after = Pt(48)

    p_name = doc.add_paragraph("ThS. Nguyễn Huy Cường")
    p_name.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_name.paragraph_format.right_indent = Cm(1.2)
    p_name.runs[0].bold = True

    # 4. Mục lục (Auto-updating TOC field)
    doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(12)
    r = p.add_run("MỤC LỤC")
    r.font.name = "Times New Roman"
    r.font.size = Pt(15)
    r.bold = True

    toc_p = doc.add_paragraph()
    toc_p.paragraph_format.first_line_indent = Cm(0)
    add_field(
        toc_p,
        'TOC \\o "1-3" \\h \\z \\u',
        "[Nhấn chuột phải vào đây chọn 'Update Field' hoặc nhấn Ctrl+A rồi F9 trong Microsoft Word để tự động cập nhật Mục lục và số trang]",
    )

    # 5. Danh mục hình ảnh (Auto-updating List of Figures)
    doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(12)
    r = p.add_run("DANH MỤC HÌNH ẢNH")
    r.font.name = "Times New Roman"
    r.font.size = Pt(15)
    r.bold = True

    lof_p = doc.add_paragraph()
    lof_p.paragraph_format.first_line_indent = Cm(0)
    add_field(
        lof_p,
        'TOC \\h \\z \\t "FigureCaption,1"',
        "[Nhấn chuột phải chọn 'Update Field' (hoặc Ctrl+A rồi F9) trong Microsoft Word để tự động cập nhật Danh mục hình ảnh]",
    )

    # 6. Danh mục bảng biểu (Auto-updating List of Tables)
    doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(12)
    r = p.add_run("DANH MỤC BẢNG BIỂU")
    r.font.name = "Times New Roman"
    r.font.size = Pt(15)
    r.bold = True

    lot_p = doc.add_paragraph()
    lot_p.paragraph_format.first_line_indent = Cm(0)
    add_field(
        lot_p,
        'TOC \\h \\z \\t "TableCaption,1"',
        "[Nhấn chuột phải chọn 'Update Field' (hoặc Ctrl+A rồi F9) trong Microsoft Word để tự động cập nhật Danh mục bảng biểu]",
    )


def start_numbered_section(doc: Document):
    sec = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section_margins(sec)
    sec.footer.is_linked_to_previous = False
    sec.header.is_linked_to_previous = False

    # Restart page numbering at 1
    sectPr = sec._sectPr
    pgNumType = OxmlElement("w:pgNumType")
    pgNumType.set(qn("w:start"), "1")
    sectPr.append(pgNumType)

    # Centered PAGE number in footer
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_before = Pt(0)
    fp.paragraph_format.space_after = Pt(0)
    add_field(fp, "PAGE")


def add_table_from_md(doc: Document, md_lines: list[str]):
    rows = []
    for idx, line in enumerate(md_lines):
        # Skip separator row like |---|---|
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

    # Compute smart widths (total printable width = 21 - 3.5 - 2.0 = 15.5 cm)
    if num_cols == 4 and rows[0][0] == "Tên trường":
        widths = [Cm(3.2), Cm(2.8), Cm(3.2), Cm(6.3)]
    elif num_cols == 4:
        widths = [Cm(3.4), Cm(2.2), Cm(5.4), Cm(4.5)]
    elif num_cols == 3:
        widths = [Cm(4.5), Cm(4.5), Cm(6.5)]
    else:
        w = 15.5 / num_cols
        widths = [Cm(w)] * num_cols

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
            set_cell_margins(cell, top=60, bottom=60, left=90, right=90)
            if r_idx == 0:
                set_cell_shading(cell, "E8EEF5")
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15
            p.paragraph_format.first_line_indent = Cm(0)
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            add_formatted_runs(p, val, base_size=11.5, base_bold=(r_idx == 0))

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(4)


def add_centered_picture(doc: Document, img_path: Path, max_w_cm: float = 15.2, max_h_cm: float = 19.0):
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
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run()
    run.add_picture(str(img_path), width=Cm(round(target_w, 2)))


def add_mermaid_box(doc: Document, code_lines: list[str]):
    DIAGRAM_COUNTER[0] += 1
    img_path = IMG_DIR / f"diagram_{DIAGRAM_COUNTER[0]:02d}.png"
    if img_path.exists() and img_path.stat().st_size > 1000:
        add_centered_picture(doc, img_path, max_w_cm=15.3, max_h_cm=19.2)
        return

    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="94A3B8", sz="6", val="single")
    cell = tbl.rows[0].cells[0]
    cell.width = Cm(15.5)
    set_cell_shading(cell, "F8FAFC")
    set_cell_margins(cell, top=100, bottom=100, left=140, right=140)
    p1 = cell.paragraphs[0]
    p1.paragraph_format.space_after = Pt(0)
    p1.paragraph_format.line_spacing = 1.05
    p1.paragraph_format.first_line_indent = Cm(0)
    r1 = p1.add_run("\n".join(code_lines))
    r1.font.name = "Consolas"
    r1.font.size = Pt(8.5)


def add_screenshot_box(doc: Document, title_line: str, guide_line: str):
    # Extract caption like "Hình 3.6: Giao diện trang Đăng nhập..."
    m = re.search(r"Chèn\s+(Hình\s+([\d\.]+[a-z]?):\s*[^\]]+)", title_line)
    caption_text = (m.group(1).strip() if m else title_line.strip("[] ")).replace("`", "")
    fig_num = m.group(2).replace(".", "_") if m else ""
    img_path = IMG_DIR / f"fig_{fig_num}.png" if fig_num else None

    if img_path and img_path.exists() and img_path.stat().st_size > 1000:
        add_centered_picture(doc, img_path, max_w_cm=15.2, max_h_cm=17.5)
        cap = doc.add_paragraph(caption_text, style="FigureCaption")
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        return

    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="94A3B8", sz="6", val="dashed")
    cell = tbl.rows[0].cells[0]
    cell.width = Cm(15.5)
    set_cell_shading(cell, "F8FAFC")
    set_cell_margins(cell, top=180, bottom=180, left=180, right=180)
    set_row_cant_split(tbl.rows[0])

    p0 = cell.paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p0.paragraph_format.space_after = Pt(4)
    p0.paragraph_format.first_line_indent = Cm(0)
    r0 = p0.add_run(f"[CHƯA CÓ ẢNH — {caption_text}]")
    r0.font.name = "Times New Roman"
    r0.font.size = Pt(12)
    r0.bold = True

    cap = doc.add_paragraph(caption_text, style="FigureCaption")
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER


def add_formula_paragraph(doc: Document, formula_text: str):
    # Convert simple LaTeX formulas used in Chapter 2 into crisp readable math text
    clean = formula_text.strip().strip("$").strip()
    clean = clean.replace(r"\text{vectorScore}", "vectorScore")
    clean = clean.replace(r"\text{hybridScore}", "hybridScore")
    clean = clean.replace(r"\text{ftsScore}", "ftsScore")
    clean = clean.replace(r"\mathbf{e}_c", "e_c").replace(r"\mathbf{e}_q", "e_q")
    clean = clean.replace(r"\Leftrightarrow", "⇔")
    clean = clean.replace(r"\max\bigl(", "max(").replace(r"\min\bigl(", "min(").replace(r"\bigr)", ")")
    clean = clean.replace(r"\times", "×").replace(r"\;", " ").replace("{,}", ",")

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(6)
    r = p.add_run(clean)
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)
    r.italic = True


def render_markdown_body(doc: Document, md_text: str, first_h1_no_break=False):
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
            i += 1  # skip closing ```
            add_mermaid_box(doc, code_lines)
            continue

        # Display math $$ ... $$
        if stripped.startswith("$$") and stripped.endswith("$$"):
            add_formula_paragraph(doc, stripped)
            i += 1
            continue

        # Screenshot blockquote (> **[Chèn Hình 3.x: ...]**)
        if stripped.startswith(">") and "Chèn Hình" in stripped:
            title_line = stripped.lstrip("> ").strip()
            guide_line = ""
            if i + 1 < n and lines[i + 1].strip().startswith(">"):
                guide_line = lines[i + 1].strip().lstrip("> ").strip()
                i += 1
            add_screenshot_box(doc, title_line, guide_line)
            i += 1
            continue

        # Markdown Table
        if stripped.startswith("|") and stripped.endswith("|"):
            tbl_lines = []
            while i < n and lines[i].strip().startswith("|") and lines[i].strip().endswith("|"):
                tbl_lines.append(lines[i])
                i += 1
            add_table_from_md(doc, tbl_lines)
            continue

        # Headings
        if stripped.startswith("# "):
            title = stripped[2:].strip()
            if h1_seen or not first_h1_no_break:
                doc.add_page_break()
            h1_seen = True
            p = doc.add_paragraph(title, style="Heading 1")
            i += 1
            continue

        if stripped.startswith("## "):
            title = stripped[3:].strip()
            if title.upper() == "LỜI MỞ ĐẦU":
                if h1_seen or not first_h1_no_break:
                    doc.add_page_break()
                h1_seen = True
                doc.add_paragraph(title, style="Heading 1")
            else:
                doc.add_paragraph(title, style="Heading 2")
            i += 1
            continue

        if stripped.startswith("### "):
            doc.add_paragraph(stripped[4:].strip(), style="Heading 3")
            i += 1
            continue

        if stripped.startswith("#### "):
            title = stripped[5:].strip()
            if title.startswith("Bảng "):
                p = doc.add_paragraph(style="TableCaption")
                add_formatted_runs(p, title, base_size=12, base_bold=True)
            else:
                doc.add_paragraph(title, style="Heading 4")
            i += 1
            continue

        # Figure caption (*Hình x.y: ...*)
        if re.match(r"^\*Hình\s+[\d\.]+[a-z]?:.*\*$", stripped):
            cap_text = stripped.strip("*").replace("`", "")
            doc.add_paragraph(cap_text, style="FigureCaption")
            i += 1
            continue

        # Bullet list
        if stripped.startswith("- "):
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.line_spacing = 1.5
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            add_formatted_runs(p, stripped[2:].strip(), base_size=13)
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
            p.paragraph_format.left_indent = Cm(0.85)
            p.paragraph_format.first_line_indent = Cm(-0.85)
            p.paragraph_format.space_after = Pt(6)
            add_formatted_runs(p, stripped, base_size=13)
            i += 1
            continue

        # Normal paragraph (clean inline LaTeX markers if any)
        clean_p = stripped
        clean_p = clean_p.replace(r"$\mathbf{e}_c$", "e_c").replace(r"$\mathbf{e}_q$", "e_q")
        clean_p = clean_p.replace(r"$\text{ftsScore}$", "ftsScore")
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(1.0)
        add_formatted_runs(p, clean_p, base_size=13)
        i += 1


def extract_from_marker(path: Path, marker: str) -> str:
    content = path.read_text(encoding="utf-8")
    idx = content.find(marker)
    return content[idx:] if idx != -1 else content


def main():
    doc = Document()
    configure_section_margins(doc.sections[0])
    configure_styles(doc)
    enable_update_fields_on_open(doc)

    # Section 1: Cover, Lời cảm ơn, Nhận xét GVHD, Mục lục, Danh mục hình ảnh, Danh mục bảng biểu (NO page numbers)
    build_front_matter(doc)

    # Section 2: Lời mở đầu + Chương 1..4 + Tài liệu tham khảo (Page numbering starts at 1)
    start_numbered_section(doc)

    part1 = extract_from_marker(BASE_DIR / "01-mo-dau-chuong-1.md", "## LỜI MỞ ĐẦU")
    part2 = (BASE_DIR / "02-chuong-2.md").read_text(encoding="utf-8")
    part3 = (BASE_DIR / "03-chuong-3.md").read_text(encoding="utf-8")
    part4 = (BASE_DIR / "04-chuong-4-tltk.md").read_text(encoding="utf-8")

    render_markdown_body(doc, part1, first_h1_no_break=True)
    render_markdown_body(doc, part2, first_h1_no_break=False)
    render_markdown_body(doc, part3, first_h1_no_break=False)
    render_markdown_body(doc, part4, first_h1_no_break=False)

    DIAGRAM_COUNTER[0] = 0
    doc.save(str(OUTPUT_PATH))
    doc.save(str(FINAL_OUTPUT_PATH))
    print(f"Generated successfully: {OUTPUT_PATH} ({OUTPUT_PATH.stat().st_size:,} bytes)")
    print(f"Generated FINAL copy : {FINAL_OUTPUT_PATH} ({FINAL_OUTPUT_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
