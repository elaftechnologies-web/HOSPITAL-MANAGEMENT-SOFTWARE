"""
Universal Dynamic ReportLab PDF Generator Engine for HMS Report Format Builder.
Renders customized PDFs based on user-defined layout_config JSON for ALL hospital document types:
- PRESCRIPTION (OPD Prescription Slip)
- LAB_REPORT (Lab & Diagnostic Test Report)
- BLOOD_BANK_REPORT (Blood Issue / Donation Slip)
- RADIOLOGY_REPORT (X-Ray / CT / MRI Report)
- DISCHARGE_SUMMARY (Inpatient Discharge Summary)
- INVOICE (Patient Billing Invoice / Receipt)
- PATIENT_SLIP (OPD Registration & Token Queue Slip)
- STAFF_ID_CARD (Staff Official QR Badge)
"""
from django.conf import settings
import io
import os
import qrcode
from reportlab.lib.pagesizes import letter, A4, landscape
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch, mm
from reportlab.graphics.barcode import code128


def hex_to_color(hex_str, default=colors.HexColor('#1e40af')):
    if not hex_str:
        return default
    try:
        return colors.HexColor(hex_str)
    except Exception:
        return default


def generate_barcode_flowable(barcode_type, data_value, width=65, height=65):
    """Generates Code128 or 2D QR Code flowable element."""
    if not data_value:
        data_value = f"{settings.APP_NAME}-REF-2026-0001"

    if barcode_type == 'qr':
        try:
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_M,
                box_size=5,
                border=1,
            )
            qr.add_data(str(data_value))
            qr.make(fit=True)
            img = qr.make_image(fill_color="black", back_color="white")
            buffer = io.BytesIO()
            img.save(buffer, format='PNG')
            buffer.seek(0)
            return RLImage(buffer, width=width, height=height)
        except Exception:
            pass

    # Default: Code128 Barcode
    try:
        from reportlab.graphics.shapes import Drawing
        barcode_obj = code128.Code128(str(data_value), barHeight=25, barWidth=1.0)
        d = Drawing(120, 30)
        d.add(barcode_obj)
        return d
    except Exception:
        return Paragraph(f"<b>[{data_value}]</b>", getSampleStyleSheet()['Normal'])


def fetch_image_flowable(logo_url, width=65, height=50, sub_style=None):
    """Fetches logo image from HTTP URL, relative media path, or local file into a ReportLab RLImage."""
    if not logo_url:
        return None

    if isinstance(logo_url, str):
        # 1. Handle relative /media/ or media/ paths
        if '/media/' in logo_url or logo_url.startswith('media/'):
            try:
                from django.conf import settings
                rel_path = logo_url.split('/media/', 1)[-1] if '/media/' in logo_url else logo_url.replace('media/', '', 1)
                full_path = os.path.join(settings.MEDIA_ROOT, rel_path)
                if os.path.exists(full_path):
                    return RLImage(full_path, width=width, height=height)
            except Exception:
                pass

        # 2. Handle HTTP/HTTPS URLs
        if logo_url.startswith('http://') or logo_url.startswith('https://'):
            try:
                import urllib.request
                req = urllib.request.Request(logo_url, headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(req, timeout=3) as resp:
                    img_bytes = resp.read()
                    return RLImage(io.BytesIO(img_bytes), width=width, height=height)
            except Exception:
                pass

        # 3. Handle direct filesystem path
        if os.path.exists(logo_url):
            try:
                return RLImage(logo_url, width=width, height=height)
            except Exception:
                pass

    return Paragraph("<b>[HMS SYSTEM LOGO]</b>", sub_style) if sub_style else Paragraph("<b>[LOGO]</b>", getSampleStyleSheet()['Normal'])


from reportlab.pdfgen import canvas

def build_staff_id_card_pdf(layout_config, report_data=None):
    """
    Renders a print-ready double-sided vector PDF ID card (85.6mm x 54mm standard CR80 size).
    Features a clean WHITE card background, colored accent branding strip, staff photo,
    scannable QR code, office/emergency contact numbers, validity dates, return address notice,
    and Code128 barcode.
    """
    layout_config = layout_config or {}
    report_data = report_data or {}
    
    header_cfg = layout_config.get('header', {})
    styling_cfg = layout_config.get('styling', {})
    
    primary_hex = styling_cfg.get('primary_color', '#1e40af')
    primary_color = hex_to_color(primary_hex, colors.HexColor('#1e40af'))
    accent_hex = styling_cfg.get('accent_color', '#0284c7')
    accent_color = hex_to_color(accent_hex, colors.HexColor('#0284c7'))
    
    hospital_name = header_cfg.get('hospital_name', settings.APP_NAME).upper()
    address = header_cfg.get('address', 'Main Boulevard, Healthcare District, Medical City')
    phone = header_cfg.get('phone', '')
    
    card_w, card_h = 85.6 * mm, 54 * mm
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=(card_w, card_h))
    
    # ─── FRONT SIDE (Page 1) ──────────────────────────────────────────────────
    # Clean White Background
    p.setFillColor(colors.white)
    p.rect(0, 0, card_w, card_h, fill=1, stroke=0)
    
    # Colored Accent Header Band
    p.setFillColor(primary_color)
    p.rect(0, card_h - (12 * mm), card_w, 12 * mm, fill=1, stroke=0)
    
    # Hospital Branding
    p.setFillColor(colors.white)
    p.setFont("Helvetica-Bold", 8.5)
    p.drawString(4 * mm, card_h - (5.5 * mm), hospital_name[:28])
    p.setFont("Helvetica-Bold", 5.5)
    p.setFillColor(colors.HexColor('#e0f2fe'))
    p.drawString(4 * mm, card_h - (9 * mm), "OFFICIAL STAFF IDENTIFICATION BADGE")
    
    # Photo Frame (Clean rounded square with accent border)
    photo_w, photo_h = 20 * mm, 24 * mm
    photo_x, photo_y = 4 * mm, 12 * mm
    
    p.setFillColor(colors.HexColor('#f8fafc'))
    p.setStrokeColor(primary_color)
    p.setLineWidth(1)
    p.roundRect(photo_x, photo_y, photo_w, photo_h, 2 * mm, fill=1, stroke=1)
    
    avatar_url = report_data.get('avatar_url') or report_data.get('photo_url') or report_data.get('avatar')
    avatar_drawn = False
    if avatar_url and isinstance(avatar_url, str) and os.path.exists(avatar_url):
        try:
            p.drawImage(avatar_url, photo_x, photo_y, width=photo_w, height=photo_h, preserveAspectRatio=True)
            avatar_drawn = True
        except Exception:
            pass
            
    if not avatar_drawn:
        p.setFillColor(primary_color)
        p.setFont("Helvetica-Bold", 14)
        name_str = report_data.get('staff_name') or report_data.get('full_name') or 'Staff Member'
        initials = name_str[0].upper() if name_str else 'M'
        p.drawCentredString(photo_x + (photo_w / 2.0), photo_y + (photo_h / 2.0) - 4, initials)
        
    # Text details
    text_x = 26 * mm
    name = report_data.get('staff_name') or report_data.get('full_name') or 'Staff Member'
    designation = report_data.get('designation') or 'Medical Staff'
    emp_id = report_data.get('employee_id') or report_data.get('report_id') or 'EMP-2026-001'
    dept = report_data.get('department') or report_data.get('department_name') or 'General'
    blood_group = report_data.get('blood_group') or 'O+'
    
    p.setFillColor(colors.HexColor('#0f172a'))
    p.setFont("Helvetica-Bold", 9)
    p.drawString(text_x, 31 * mm, str(name)[:22])
    
    p.setFillColor(accent_color)
    p.setFont("Helvetica-Bold", 6.5)
    p.drawString(text_x, 26.5 * mm, str(designation).upper()[:26])
    
    p.setFillColor(colors.HexColor('#334155'))
    p.setFont("Helvetica-Bold", 6)
    p.drawString(text_x, 21.5 * mm, f"ID: {emp_id}")
    p.setFont("Helvetica", 6)
    p.drawString(text_x, 17.5 * mm, f"Dept: {str(dept)[:22]}")
    p.drawString(text_x, 13.5 * mm, f"Blood Group: {blood_group}")
    
    # Scannable QR Code bottom right
    qr_token = report_data.get('qr_token') or emp_id or f'{settings.APP_NAME}-QR-2026'
    try:
        qr_img = qrcode.make(str(qr_token))
        qr_buf = io.BytesIO()
        qr_img.save(qr_buf)
        qr_buf.seek(0)
        from reportlab.lib.utils import ImageReader
        img_reader = ImageReader(qr_buf)
        p.drawImage(img_reader, card_w - (20 * mm), 11 * mm, width=16*mm, height=16*mm)
    except Exception:
        pass
        
    # Bottom Accent Strip
    p.setFillColor(accent_color)
    p.rect(0, 0, card_w, 2 * mm, fill=1, stroke=0)
    
    # Outer Border on front card
    p.setStrokeColor(colors.HexColor('#cbd5e1'))
    p.setLineWidth(0.5)
    p.rect(0, 0, card_w, card_h, fill=0, stroke=1)
    
    p.showPage()
    
    # ─── BACK SIDE (Page 2) ───────────────────────────────────────────────────
    p.setFillColor(colors.white)
    p.rect(0, 0, card_w, card_h, fill=1, stroke=0)
    
    # Back Header Band
    p.setFillColor(colors.HexColor('#0f172a'))
    p.rect(0, card_h - (8 * mm), card_w, 8 * mm, fill=1, stroke=0)
    p.setFillColor(colors.white)
    p.setFont("Helvetica-Bold", 6.5)
    p.drawCentredString(card_w / 2.0, card_h - (5.5 * mm), "HOSPITAL ADMINISTRATIVE & EMERGENCY INFO")
    
    # Info details
    office_phone = report_data.get('contact_number') or phone
    emergency_contact = report_data.get('emergency_contact') or report_data.get('contact_number') or '+92 300 1234567'
    validity = report_data.get('validity_period') or '2026 – 2028 (2 Years)'
    
    p.setFillColor(colors.HexColor('#334155'))
    p.setFont("Helvetica", 6)
    p.drawString(5 * mm, 38 * mm, f"Office Phone: {office_phone}")
    p.drawString(5 * mm, 34 * mm, f"Emergency Contact: {emergency_contact}")
    p.drawString(5 * mm, 30 * mm, f"Card Validity: {validity}")
    p.drawString(5 * mm, 26 * mm, f"Security Token: {str(qr_token)[:16].upper()}")
    
    # Return Box
    p.setFillColor(colors.HexColor('#f8fafc'))
    p.setStrokeColor(colors.HexColor('#cbd5e1'))
    p.roundRect(4 * mm, 11 * mm, card_w - (8 * mm), 12 * mm, 1.5 * mm, fill=1, stroke=1)
    
    p.setFillColor(colors.HexColor('#475569'))
    p.setFont("Helvetica-Bold", 5.5)
    p.drawCentredString(card_w / 2.0, 20 * mm, f"PROPERTY OF {settings.APP_NAME.upper()}")
    p.setFont("Helvetica", 5)
    p.drawCentredString(card_w / 2.0, 16.5 * mm, f"If found, please return to: {hospital_name}")
    p.drawCentredString(card_w / 2.0, 13 * mm, address[:55])
    
    # Secondary Code128 Barcode at bottom
    try:
        from reportlab.graphics.barcode import code128
        from reportlab.graphics import renderPDF
        from reportlab.graphics.shapes import Drawing
        bc = code128.Code128(str(emp_id), barHeight=12, barWidth=0.8)
        d = Drawing(120, 14)
        d.add(bc)
        renderPDF.draw(d, p, (card_w / 2.0) - 25, 2 * mm)
    except Exception:
        p.setFillColor(colors.HexColor('#0f172a'))
        p.setFont("Helvetica-Bold", 6)
        p.drawCentredString(card_w / 2.0, 3 * mm, f"[{emp_id}]")
        
    p.setStrokeColor(colors.HexColor('#cbd5e1'))
    p.setLineWidth(0.5)
    p.rect(0, 0, card_w, card_h, fill=0, stroke=1)
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return buffer.getvalue()



def build_opd_token_receipt_pdf(layout_config, report_data=None):
    """
    Renders a professional, beautifully aligned OPD Token + Fee Receipt as an A5 PDF (148mm × 210mm).
    """
    from reportlab.lib.pagesizes import A5
    layout_config = layout_config or {}
    report_data = report_data or {}

    header_cfg = layout_config.get('header', {})
    footer_cfg = layout_config.get('footer', {})
    styling_cfg = layout_config.get('styling', {})
    fields_cfg = layout_config.get('fields', [])

    visible_keys = {f['key'] for f in fields_cfg if f.get('visible', True)}
    show_qr = 'show_qr_code' in visible_keys
    show_amount_words = 'amount_in_words' in visible_keys

    # Colors
    primary_color = hex_to_color(styling_cfg.get('primary_color', '#0f4c81'))
    accent_color = hex_to_color(styling_cfg.get('accent_color', '#0284c7'))
    text_color = hex_to_color(styling_cfg.get('text_color', '#0f172a'))

    page_w, page_h = A5  # 419.53 x 595.28 pts
    margin = 15 * mm  # ~42.5 pt margin
    content_w = page_w - (2 * margin)

    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=A5)
    p.setTitle(f"OPD Token Receipt — {report_data.get('receipt_number', '')}")

    y = page_h - margin  # starts at top (approx 552 pt)

    # ── 1. HEADER ─────────────────────────────────────────────────────────────
    hospital_name = header_cfg.get('hospital_name', settings.APP_NAME).upper()
    tagline = header_cfg.get('tagline', 'Excellence in Healthcare & Diagnostics')
    address = header_cfg.get('address', 'Main Boulevard, Healthcare District, Medical City')
    phone = header_cfg.get('phone', '')
    logo_url = header_cfg.get('logo_url', '')
    logo_width = 48  # pt

    logo_img = fetch_image_flowable(logo_url, width=logo_width, height=logo_width * 0.75) if logo_url else None
    logo_drawn = False

    if logo_img and hasattr(logo_img, 'drawOn'):
        try:
            logo_img.drawOn(p, margin, y - (logo_width * 0.75))
            logo_drawn = True
        except Exception:
            pass

    text_x = margin + logo_width + 8 if logo_drawn else margin
    p.setFillColor(primary_color)
    p.setFont('Helvetica-Bold', 12)
    p.drawString(text_x, y - 10, hospital_name)

    p.setFillColor(accent_color)
    p.setFont('Helvetica-Bold', 8)
    p.drawString(text_x, y - 21, tagline)

    p.setFillColor(colors.HexColor('#475569'))
    p.setFont('Helvetica', 7.5)
    p.drawString(text_x, y - 31, address)
    p.drawString(text_x, y - 40, phone)

    y -= 48

    # Header divider rule
    p.setStrokeColor(primary_color)
    p.setLineWidth(1.5)
    p.line(margin, y, page_w - margin, y)
    y -= 4

    # ── 2. DOCUMENT TITLE STRIP ───────────────────────────────────────────────
    title_h = 15
    p.setFillColor(primary_color)
    p.rect(margin, y - title_h, content_w, title_h, fill=1, stroke=0)
    p.setFillColor(colors.white)
    p.setFont('Helvetica-Bold', 8.5)
    p.drawCentredString(page_w / 2, y - title_h + 4, 'OPD TOKEN & FEE RECEIPT')
    y -= title_h + 8

    # ── 3. TOKEN NUMBER BADGE & FLANKING DETAILS ──────────────────────────────
    token_num = report_data.get('token_number', 'T-001')
    receipt_num = report_data.get('receipt_number', 'RCP-000001')
    appt_date = report_data.get('appointment_date', '')
    slot_time = report_data.get('slot_time', '')

    badge_h = 36
    badge_w = 170
    badge_x = (page_w - badge_w) / 2

    # Outer glow
    p.setFillColor(colors.HexColor('#e0f2fe'))
    p.roundRect(badge_x - 2, y - badge_h - 2, badge_w + 4, badge_h + 4, 6, fill=1, stroke=0)
    # Main badge
    p.setFillColor(primary_color)
    p.roundRect(badge_x, y - badge_h, badge_w, badge_h, 5, fill=1, stroke=0)
    # Badge text
    p.setFillColor(colors.HexColor('#bae6fd'))
    p.setFont('Helvetica-Bold', 6.5)
    p.drawCentredString(page_w / 2, y - 9, 'OPD TOKEN NUMBER')
    p.setFillColor(colors.white)
    p.setFont('Helvetica-Bold', 20)
    p.drawCentredString(page_w / 2, y - 29, token_num)

    # Flanking metadata
    p.setFillColor(text_color)
    p.setFont('Helvetica', 7.5)
    p.drawString(margin, y - 12, f"Date: {appt_date}")
    p.drawString(margin, y - 23, f"Time: {slot_time}")

    p.drawRightString(page_w - margin, y - 12, "Receipt #:")
    p.setFont('Helvetica-Bold', 8)
    p.setFillColor(primary_color)
    p.drawRightString(page_w - margin, y - 24, receipt_num)

    y -= badge_h + 10

    # Thin divider
    p.setStrokeColor(colors.HexColor('#cbd5e1'))
    p.setLineWidth(0.5)
    p.line(margin, y, page_w - margin, y)
    y -= 8

    # ── 4. PATIENT & APPOINTMENT INFO CARDS (2-COLUMN GRID) ───────────────────
    gap = 14
    col_w = (content_w - gap) / 2
    left_x = margin
    right_x = margin + col_w + gap

    def draw_section_header(x, y_pos, title, width):
        p.setFillColor(colors.HexColor('#f1f5f9'))
        p.setStrokeColor(colors.HexColor('#cbd5e1'))
        p.setLineWidth(0.5)
        p.rect(x, y_pos - 14, width, 14, fill=1, stroke=1)
        p.setFillColor(primary_color)
        p.setFont('Helvetica-Bold', 7.5)
        p.drawString(x + 5, y_pos - 10, title)
        return y_pos - 14

    def draw_field(x, y_pos, label, value, width):
        # Label
        p.setFillColor(colors.HexColor('#64748b'))
        p.setFont('Helvetica-Bold', 6.5)
        p.drawString(x + 2, y_pos - 9, label.upper())
        # Value
        p.setFillColor(text_color)
        p.setFont('Helvetica-Bold', 8.5)
        max_chars = int(width / 5.2)
        val_str = str(value)[:max_chars] if value else '—'
        p.drawString(x + 2, y_pos - 20, val_str)
        return y_pos - 26

    # Left Column: Patient Info
    left_y = y
    left_y = draw_section_header(left_x, left_y, '■  PATIENT INFORMATION', col_w)
    left_y -= 4
    if 'patient_name' in visible_keys:
        left_y = draw_field(left_x, left_y, 'Patient Name', report_data.get('patient_name', '—'), col_w)
    if 'patient_id' in visible_keys:
        left_y = draw_field(left_x, left_y, 'MRN / Patient ID', report_data.get('patient_id', '—'), col_w)
    if 'age_gender' in visible_keys:
        left_y = draw_field(left_x, left_y, 'Age / Gender', report_data.get('age_gender', '—'), col_w)

    # Right Column: Appointment Details
    right_y = y
    right_y = draw_section_header(right_x, right_y, '■  APPOINTMENT DETAILS', col_w)
    right_y -= 4
    if 'doctor_name' in visible_keys:
        right_y = draw_field(right_x, right_y, 'Consultant Doctor', report_data.get('doctor_name', '—'), col_w)
    if 'department_name' in visible_keys:
        right_y = draw_field(right_x, right_y, 'Department / OPD', report_data.get('department_name', '—'), col_w)
    if 'doctor_reg_number' in visible_keys:
        right_y = draw_field(right_x, right_y, 'PMDC Reg. No.', report_data.get('doctor_reg_number', '—'), col_w)

    y = min(left_y, right_y) - 2
    p.setStrokeColor(colors.HexColor('#cbd5e1'))
    p.setLineWidth(0.5)
    p.line(margin, y, page_w - margin, y)
    y -= 8

    # ── 5. FEE PAYMENT DETAILS BOX ────────────────────────────────────────────
    fee_amount = report_data.get('fee_amount', '0.00')
    payment_method = report_data.get('payment_method', 'Cash')
    amount_in_words = report_data.get('amount_in_words', '')

    # Fee section header
    p.setFillColor(colors.HexColor('#f0fdf4'))
    p.setStrokeColor(colors.HexColor('#86efac'))
    p.setLineWidth(0.5)
    p.rect(margin, y - 14, content_w, 14, fill=1, stroke=1)
    p.setFillColor(colors.HexColor('#166534'))
    p.setFont('Helvetica-Bold', 7.5)
    p.drawString(margin + 5, y - 10, '■  FEE PAYMENT DETAILS')
    y -= 14 + 4

    # Fee Box Card
    fee_box_h = 42
    p.setFillColor(colors.HexColor('#f0fdf4'))
    p.setStrokeColor(colors.HexColor('#86efac'))
    p.setLineWidth(0.75)
    p.roundRect(margin, y - fee_box_h, content_w, fee_box_h, 4, fill=1, stroke=1)

    # Fee Amount (Large Green)
    p.setFillColor(colors.HexColor('#166534'))
    p.setFont('Helvetica-Bold', 16)
    p.drawString(margin + 8, y - 20, f"Rs. {fee_amount}")

    # Payment Method (Right aligned)
    p.setFillColor(colors.HexColor('#15803d'))
    p.setFont('Helvetica-Bold', 7.5)
    p.drawRightString(page_w - margin - 8, y - 12, "Payment Method:")
    p.setFont('Helvetica-Bold', 9)
    p.drawRightString(page_w - margin - 8, y - 23, payment_method)

    # Amount in Words (inside fee box bottom)
    if show_amount_words and amount_in_words:
        p.setFillColor(colors.HexColor('#374151'))
        p.setFont('Helvetica', 7)
        p.drawString(margin + 8, y - 36, f"In Words: {amount_in_words[:70]}")

    y -= fee_box_h + 8

    # Thin divider
    p.setStrokeColor(colors.HexColor('#cbd5e1'))
    p.setLineWidth(0.5)
    p.line(margin, y, page_w - margin, y)
    y -= 8

    # ── 6. ISSUED BY & REPRINT NOTICE ─────────────────────────────────────────
    operator = report_data.get('operator_name', 'Reception')
    reprint = report_data.get('reprint_count', 0)
    issued_at_str = report_data.get('issued_at', '')

    p.setFillColor(colors.HexColor('#64748b'))
    p.setFont('Helvetica', 7)
    p.drawString(margin, y, "Issued By: ")
    p.setFont('Helvetica-Bold', 7)
    p.setFillColor(text_color)
    p.drawString(margin + 42, y, operator)

    p.setFont('Helvetica', 7)
    p.setFillColor(colors.HexColor('#64748b'))
    p.drawRightString(page_w - margin, y, f"Issued At: {issued_at_str}")

    if reprint and int(reprint) > 0:
        y -= 11
        p.setFillColor(colors.HexColor('#dc2626'))
        p.setFont('Helvetica-Bold', 7)
        p.drawCentredString(page_w / 2, y, f"*** REPRINT #{reprint} — Original token & receipt numbers unchanged ***")

    y -= 12

    # ── 7. QR CODE ────────────────────────────────────────────────────────────
    if show_qr:
        qr_data = f"{receipt_num}|{token_num}|{report_data.get('patient_id', '')}"
        try:
            import qrcode as qr_module
            qr = qr_module.QRCode(version=1, error_correction=qr_module.constants.ERROR_CORRECT_M, box_size=3, border=1)
            qr.add_data(qr_data)
            qr.make(fit=True)
            qr_img = qr.make_image(fill_color='black', back_color='white')
            qr_buffer = io.BytesIO()
            qr_img.save(qr_buffer, format='PNG')
            qr_buffer.seek(0)
            qr_size = 65  # pt (~23mm)
            qr_flowable = RLImage(qr_buffer, width=qr_size, height=qr_size)
            qr_x = (page_w - qr_size) / 2
            qr_y = y - qr_size
            qr_flowable.drawOn(p, qr_x, qr_y)

            p.setFillColor(colors.HexColor('#64748b'))
            p.setFont('Helvetica', 6)
            p.drawCentredString(page_w / 2, qr_y - 7, 'Scan for quick patient lookup')
            y = qr_y - 14
        except Exception:
            pass

    # ── 8. FOOTER ─────────────────────────────────────────────────────────────
    footer_note = footer_cfg.get('custom_text', 'Please arrive 10 minutes before your scheduled token time.')
    disclaimer = footer_cfg.get('disclaimer_text', 'This is your official OPD fee receipt. Please keep it safe and present it at doctor\'s desk.')

    # Position footer neatly at bottom margin
    footer_y = margin + 35
    p.setStrokeColor(primary_color)
    p.setLineWidth(1)
    p.line(margin, footer_y, page_w - margin, footer_y)

    p.setFillColor(primary_color)
    p.setFont('Helvetica-Bold', 7.5)
    p.drawCentredString(page_w / 2, footer_y - 10, f"■  {footer_note}")

    p.setFillColor(colors.HexColor('#64748b'))
    p.setFont('Helvetica', 6.5)
    p.drawCentredString(page_w / 2, footer_y - 19, disclaimer[:90])

    p.setFillColor(primary_color)
    p.setFont('Helvetica-Bold', 7)
    p.drawCentredString(page_w / 2, footer_y - 28, f"✦  {hospital_name}  —  {tagline}  ✦")

    p.showPage()
    p.save()
    buffer.seek(0)
    return buffer.getvalue()



def build_dynamic_pdf(layout_config, report_data=None, sample_mode=False):
    """
    Renders a PDF byte buffer based on layout_config JSON and report_data dict.
    Supports ALL hospital report types dynamically.
    """
    if not layout_config:
        from .defaults import DEFAULT_HEADER, DEFAULT_BARCODE, DEFAULT_FOOTER, DEFAULT_STYLING
        layout_config = {
            'header': DEFAULT_HEADER,
            'barcode': DEFAULT_BARCODE,
            'footer': DEFAULT_FOOTER,
            'styling': DEFAULT_STYLING,
            'fields': []
        }

    report_type = (report_data or {}).get('report_type', 'LAB_REPORT')
    if report_type == 'STAFF_ID_CARD':
        return build_staff_id_card_pdf(layout_config, report_data)
    if report_type == 'OPD_TOKEN_RECEIPT':
        return build_opd_token_receipt_pdf(layout_config, report_data)

    header_cfg = layout_config.get('header', {})
    barcode_cfg = layout_config.get('barcode', {})
    footer_cfg = layout_config.get('footer', {})
    styling_cfg = layout_config.get('styling', {})
    fields_cfg = layout_config.get('fields', [])

    report_type = (report_data or {}).get('report_type', 'LAB_REPORT')

    # Styling colors
    primary_color = hex_to_color(styling_cfg.get('primary_color', '#1e40af'))
    accent_color = hex_to_color(styling_cfg.get('accent_color', '#0284c7'))
    text_color = hex_to_color(styling_cfg.get('text_color', '#0f172a'))

    font_family = styling_cfg.get('body_font', 'Helvetica')
    header_font = styling_cfg.get('header_font', 'Helvetica-Bold')

    buffer = io.BytesIO()
    pagesize = A4
    if styling_cfg.get('paper_size') == 'LETTER':
        pagesize = letter
    if styling_cfg.get('page_orientation') == 'landscape':
        pagesize = landscape(pagesize)

    doc = SimpleDocTemplate(
        buffer,
        pagesize=pagesize,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'HeaderTitle',
        parent=styles['Normal'],
        fontName=header_font,
        fontSize=16,
        leading=20,
        textColor=primary_color,
        alignment=0 if header_cfg.get('logo_position') != 'center' else 1
    )

    sub_style = ParagraphStyle(
        'HeaderSub',
        parent=styles['Normal'],
        fontName=font_family,
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#475569'),
        alignment=0 if header_cfg.get('logo_position') != 'center' else 1
    )

    label_style = ParagraphStyle(
        'FieldLabel',
        parent=styles['Normal'],
        fontName=header_font,
        fontSize=9,
        leading=11,
        textColor=colors.HexColor('#334155')
    )

    val_style = ParagraphStyle(
        'FieldValue',
        parent=styles['Normal'],
        fontName=font_family,
        fontSize=9,
        leading=11,
        textColor=text_color
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName=header_font,
        fontSize=9,
        leading=11,
        textColor=colors.white
    )

    story = []

    # ─── 1. HEADER SECTION ────────────────────────────────────────────────────
    if header_cfg.get('show_header', True):
        header_text = [
            Paragraph(f"<b>{header_cfg.get('hospital_name', settings.APP_NAME)}</b>", title_style),
            Paragraph(header_cfg.get('tagline', 'Excellence in Healthcare & Medical Services'), sub_style),
            Paragraph(header_cfg.get('address', 'Main Boulevard, Healthcare District'), sub_style),
            Paragraph(f"Phone: {header_cfg.get('phone', '')} | Email: {header_cfg.get('email', '')}", sub_style),
        ]

        logo_flowable = None
        if header_cfg.get('logo_url'):
            logo_flowable = fetch_image_flowable(
                header_cfg.get('logo_url'),
                width=header_cfg.get('logo_width', 65),
                height=50,
                sub_style=sub_style
            )

        barcode_flowable = None
        if barcode_cfg.get('enabled', True) and barcode_cfg.get('position', 'top_right').startswith('top'):
            target_field = barcode_cfg.get('data_field', 'report_id')
            data_val = (report_data or {}).get(target_field, (report_data or {}).get('rx_number', f'{settings.APP_NAME}-REF-001'))
            barcode_flowable = generate_barcode_flowable(barcode_cfg.get('type', 'code128'), data_val)

        header_table_data = []
        if logo_flowable and barcode_flowable:
            header_table_data = [[logo_flowable, header_text, barcode_flowable]]
            col_widths = [80, 330, 110]
        elif logo_flowable:
            header_table_data = [[logo_flowable, header_text]]
            col_widths = [80, 440]
        elif barcode_flowable:
            header_table_data = [[header_text, barcode_flowable]]
            col_widths = [410, 110]
        else:
            header_table_data = [[header_text]]
            col_widths = [520]

        htable = Table(header_table_data, colWidths=col_widths)
        htable.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 0),
        ]))
        story.append(htable)
        story.append(Spacer(1, 6))

        border_color_hex = header_cfg.get('border_color', '#1e40af')
        story.append(HRFlowable(width="100%", thickness=2, color=hex_to_color(border_color_hex), spaceAfter=10))

    # ─── 2. REPORT TITLE BAR ──────────────────────────────────────────────────
    doc_title = (report_data or {}).get('document_title', 'OFFICIAL MEDICAL DOCUMENT')
    title_bar_style = ParagraphStyle(
        'DocTitleStyle',
        parent=styles['Normal'],
        fontName=header_font,
        fontSize=12,
        leading=14,
        textColor=colors.white,
        alignment=1
    )
    title_table = Table([[Paragraph(f"<b>{doc_title.upper()}</b>", title_bar_style)]], colWidths=[520])
    title_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), primary_color),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(title_table)
    story.append(Spacer(1, 10))

    # ─── 3. BODY METADATA FIELDS ──────────────────────────────────────────────
    sorted_fields = sorted([f for f in fields_cfg if f.get('visible', True)], key=lambda x: x.get('order', 99))
    field_data = report_data or {}

    meta_rows = []
    curr_row = []
    excluded_keys = [
        'results_items', 'medicines', 'line_items', 'findings', 'impression',
        'clinical_notes', 'notes', 'treatment_given', 'followup_instructions'
    ]

    for f in sorted_fields:
        key = f.get('key')
        label = f.get('label', key)
        val = field_data.get(key)
        if val is None or key in excluded_keys:
            continue

        p_label = Paragraph(f"<b>{label}:</b>", label_style)
        p_val = Paragraph(str(val), val_style)

        curr_row.extend([p_label, p_val])
        if len(curr_row) == 4:
            meta_rows.append(curr_row)
            curr_row = []

    if curr_row:
        while len(curr_row) < 4:
            curr_row.extend([Paragraph("", label_style), Paragraph("", val_style)])
        meta_rows.append(curr_row)

    if meta_rows:
        meta_table = Table(meta_rows, colWidths=[120, 140, 120, 140])
        meta_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('TOPPADDING', (0,0), (-1,-1), 3),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ]))
        story.append(meta_table)
        story.append(Spacer(1, 12))

    # ─── 4. DYNAMIC CONTENT TABLE (PRESCRIPTION / LAB / INVOICE / OTHER) ─────
    if report_type == 'PRESCRIPTION' or 'medicines' in field_data:
        # PRESCRIPTION MEDICINES TABLE
        story.append(Paragraph("<b>PRESCRIBED MEDICATIONS & DOSAGE PLAN (Rx):</b>", label_style))
        story.append(Spacer(1, 4))

        med_items = field_data.get('medicines', [
            {'name': 'Amoxicillin + Clavulanic Acid (Augmentin 625mg)', 'dosage': '1 Tablet', 'frequency': '1-0-1 (BD)', 'duration': '5 Days', 'instructions': 'Take after meals with water'},
            {'name': 'Paracetamol (Panadol 500mg)', 'dosage': '1-2 Tablets', 'frequency': '1-1-1 (TDS SOS)', 'duration': '3 Days', 'instructions': 'For fever or mild pain'},
            {'name': 'Omeprazole (Risek 20mg)', 'dosage': '1 Capsule', 'frequency': '1-0-0 (OD)', 'duration': '7 Days', 'instructions': '30 mins before breakfast'},
        ])

        rx_table_data = [
            [
                Paragraph("<b>MEDICINE NAME & STRENGTH</b>", table_header_style),
                Paragraph("<b>DOSAGE</b>", table_header_style),
                Paragraph("<b>FREQUENCY</b>", table_header_style),
                Paragraph("<b>DURATION</b>", table_header_style),
                Paragraph("<b>INSTRUCTIONS / ADVICE</b>", table_header_style),
            ]
        ]

        for m in med_items:
            rx_table_data.append([
                Paragraph(f"<b>{m.get('name', '')}</b>", val_style),
                Paragraph(m.get('dosage', '1 Tab'), val_style),
                Paragraph(f"<b>{m.get('frequency', '1-0-1')}</b>", val_style),
                Paragraph(m.get('duration', '5 Days'), val_style),
                Paragraph(m.get('instructions', 'After meals'), val_style),
            ])

        rx_table = Table(rx_table_data, colWidths=[160, 75, 85, 70, 130])
        rx_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), primary_color),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
        ]))
        story.append(rx_table)
        story.append(Spacer(1, 12))

    elif report_type == 'INVOICE' or 'line_items' in field_data:
        # ITEMIZIED & CATEGORIZED BILLING INVOICE TABLE
        story.append(Paragraph("<b>ITEMIZED MEDICAL SERVICES & HOSPITAL CHARGES:</b>", label_style))
        story.append(Spacer(1, 4))

        bill_items = field_data.get('line_items', [
            {'category': 'Consultation & OPD', 'description': 'OPD Specialist Consultation Fee (Dr. Sarah Khan)', 'qty': 1, 'price': '1500.00', 'total': '1500.00'},
            {'category': 'Laboratory Diagnostics', 'description': 'Complete Blood Count (CBC) & Serum Glucose', 'qty': 1, 'price': '1200.00', 'total': '1200.00'},
            {'category': 'Pharmacy Medications', 'description': 'Augmentin 625mg & Panadol 500mg (5 Days)', 'qty': 1, 'price': '850.00', 'total': '850.00'},
            {'category': 'Radiology & Imaging', 'description': 'Chest X-Ray PA View Digital Scan', 'qty': 1, 'price': '1800.00', 'total': '1800.00'},
            {'category': 'Inpatient & Ward', 'description': 'Deluxe Room Bed & Nursing Charges (2 Days)', 'qty': 2, 'price': '3500.00', 'total': '7000.00'},
        ])

        inv_table_data = [
            [
                Paragraph("<b>CATEGORY / CHARGE TYPE</b>", table_header_style),
                Paragraph("<b>DESCRIPTION / SERVICE DETAILS</b>", table_header_style),
                Paragraph("<b>QTY</b>", table_header_style),
                Paragraph("<b>UNIT PRICE</b>", table_header_style),
                Paragraph("<b>AMOUNT (PKR)</b>", table_header_style),
            ]
        ]

        for bi in bill_items:
            category = bi.get('category', bi.get('service_type', 'General Service')).upper()
            desc = bi.get('description', bi.get('item', 'Medical Service Charge'))
            qty = bi.get('qty', bi.get('quantity', 1))
            price = bi.get('price', bi.get('unit_price', '0.00'))
            total = bi.get('total', bi.get('amount', '0.00'))

            inv_table_data.append([
                Paragraph(f"<b>{category}</b>", val_style),
                Paragraph(desc, val_style),
                Paragraph(str(qty), val_style),
                Paragraph(f"PKR {price}", val_style),
                Paragraph(f"<b>PKR {total}</b>", val_style),
            ])

        inv_table = Table(inv_table_data, colWidths=[130, 190, 45, 75, 80])
        inv_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), primary_color),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
        ]))
        story.append(inv_table)
        story.append(Spacer(1, 10))

        # Comprehensive Financial Breakdown Box
        status_val = field_data.get('payment_status', field_data.get('status', 'PAID')).upper()
        status_color = '#16a34a' if status_val == 'PAID' else '#f59e0b' if status_val in ['PARTIAL', 'PARTIALLY PAID'] else '#dc2626'

        totals_data = [
            [Paragraph("<b>Subtotal Amount:</b>", label_style), Paragraph(f"PKR {field_data.get('subtotal', '12,350.00')}", val_style)],
            [Paragraph("<b>Concession / Discount:</b>", label_style), Paragraph(f"PKR {field_data.get('discount', '350.00')}", val_style)],
            [Paragraph("<b>Tax Amount (0% Exempt):</b>", label_style), Paragraph(f"PKR {field_data.get('tax', '0.00')}", val_style)],
            [Paragraph("<b>GRAND TOTAL PAYABLE:</b>", label_style), Paragraph(f"<font color='{primary_color.hexval()}'><b>PKR {field_data.get('total_amount', '12,000.00')}</b></font>", val_style)],
            [Paragraph("<b>Insurance Covered Amount:</b>", label_style), Paragraph(f"PKR {field_data.get('insurance_covered', '8,000.00')}", val_style)],
            [Paragraph("<b>Patient Payable Co-Pay:</b>", label_style), Paragraph(f"PKR {field_data.get('patient_payable', '4,000.00')}", val_style)],
            [Paragraph("<b>Payment Status / Mode:</b>", label_style), Paragraph(f"<font color='{status_color}'><b>[{status_val}]</b></font> via {field_data.get('payment_mode', 'Credit Card / Insurance')}", val_style)],
            [Paragraph("<b>Amount Paid to Date:</b>", label_style), Paragraph(f"PKR {field_data.get('paid_amount', '12,000.00')}", val_style)],
            [Paragraph("<b>Outstanding Balance Due:</b>", label_style), Paragraph(f"<b>PKR {field_data.get('balance_due', '0.00')}</b>", val_style)],
        ]
        tot_table = Table(totals_data, colWidths=[180, 200])
        tot_table.setStyle(TableStyle([
            ('ALIGN', (0,0), (-1,-1), 'RIGHT'),
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('TOPPADDING', (0,0), (-1,-1), 3),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ]))
        story.append(KeepTogether([tot_table]))
        story.append(Spacer(1, 12))

    elif report_type == 'PHARMACY_SALE_RECEIPT' or 'medicine_items' in field_data:
        # PHARMACY POS RECEIPT TABLE
        story.append(Paragraph("<b>DISPENSED MEDICATIONS POS RECEIPT:</b>", label_style))
        story.append(Spacer(1, 4))

        med_items = field_data.get('medicine_items', [
            {'name': 'Amoxicillin 500mg Capsule', 'qty': 10, 'price': '15.00', 'total': '150.00'},
            {'name': 'Panadol Extra 500mg Tablet', 'qty': 20, 'price': '5.00', 'total': '100.00'},
            {'name': 'Risek 20mg Capsule', 'qty': 14, 'price': '25.00', 'total': '350.00'},
        ])

        rx_sale_table_data = [
            [
                Paragraph("<b>MEDICINE NAME & STRENGTH</b>", table_header_style),
                Paragraph("<b>QTY</b>", table_header_style),
                Paragraph("<b>UNIT PRICE</b>", table_header_style),
                Paragraph("<b>AMOUNT (PKR)</b>", table_header_style),
            ]
        ]

        for mi in med_items:
            rx_sale_table_data.append([
                Paragraph(mi.get('name', ''), val_style),
                Paragraph(str(mi.get('qty', 1)), val_style),
                Paragraph(f"PKR {mi.get('price', '0.00')}", val_style),
                Paragraph(f"<b>PKR {mi.get('total', '0.00')}</b>", val_style),
            ])

        rx_sale_table = Table(rx_sale_table_data, colWidths=[240, 60, 110, 110])
        rx_sale_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), primary_color),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
        ]))
        story.append(rx_sale_table)
        story.append(Spacer(1, 10))

        summary_data = [
            [Paragraph("<b>TOTAL NET AMOUNT:</b>", label_style), Paragraph(f"<b>PKR {field_data.get('total_amount', '600.00')}</b>", val_style)],
            [Paragraph("<b>PAYMENT MODE:</b>", label_style), Paragraph(field_data.get('payment_mode', 'CASH AT COUNTER'), val_style)],
        ]
        sum_table = Table(summary_data, colWidths=[150, 150])
        sum_table.setStyle(TableStyle([
            ('ALIGN', (0,0), (-1,-1), 'RIGHT'),
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ]))
        story.append(KeepTogether([sum_table]))
        story.append(Spacer(1, 12))

    else:
        # DEFAULT DIAGNOSTIC / LAB RESULTS TABLE
        test_items = field_data.get('results_items', [
            {'test_name': field_data.get('test_name', 'Hemoglobin (Hb)'), 'result_value': field_data.get('result_value', '14.5'), 'unit': field_data.get('unit', 'g/dL'), 'reference_range': field_data.get('reference_range', '13.5 - 17.5'), 'status_flag': field_data.get('status_flag', 'NORMAL')},
            {'test_name': 'Total Leukocyte Count (WBC)', 'result_value': '8,200', 'unit': '/uL', 'reference_range': '4,000 - 11,000', 'status_flag': 'NORMAL'},
            {'test_name': 'Platelet Count', 'result_value': '245,000', 'unit': '/uL', 'reference_range': '150,000 - 450,000', 'status_flag': 'NORMAL'},
        ])

        results_table_data = [
            [
                Paragraph("<b>TEST EXAMINATION / PARAMETER</b>", table_header_style),
                Paragraph("<b>OBSERVED RESULT</b>", table_header_style),
                Paragraph("<b>UNIT</b>", table_header_style),
                Paragraph("<b>REFERENCE RANGE</b>", table_header_style),
                Paragraph("<b>STATUS / FLAG</b>", table_header_style)
            ]
        ]

        for item in test_items:
            flag_str = item.get('status_flag', 'NORMAL')
            flag_color = '#dc2626' if 'HIGH' in flag_str or 'ABNORMAL' in flag_str or 'LOW' in flag_str else '#16a34a'
            flag_p = Paragraph(f"<font color='{flag_color}'><b>{flag_str}</b></font>", val_style)

            results_table_data.append([
                Paragraph(item.get('test_name', ''), val_style),
                Paragraph(f"<b>{item.get('result_value', '')}</b>", val_style),
                Paragraph(item.get('unit', ''), val_style),
                Paragraph(item.get('reference_range', ''), val_style),
                flag_p
            ])

        results_table = Table(results_table_data, colWidths=[160, 95, 75, 110, 80])
        results_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), primary_color),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
        ]))
        story.append(results_table)
        story.append(Spacer(1, 12))

    # ─── 5. CLINICAL NOTES & ADVICE SECTION ──────────────────────────────────
    notes = field_data.get('clinical_notes') or field_data.get('notes')
    if notes:
        story.append(Paragraph("<b>CLINICAL INTERPRETATION & DOCTOR ADVICE:</b>", label_style))
        story.append(Spacer(1, 3))
        story.append(Paragraph(notes, val_style))
        story.append(Spacer(1, 12))

    # ─── 6. SIGNATURE BLOCKS ─────────────────────────────────────────────────
    if footer_cfg.get('show_signatures', True):
        sig_blocks = footer_cfg.get('signature_blocks', [])
        active_sigs = [s for s in sig_blocks if s.get('enabled', True)]
        if active_sigs:
            sig_cells = []
            col_w = int(520 / max(len(active_sigs), 1))

            for s in active_sigs:
                sig_cell = [
                    Spacer(1, 28),
                    HRFlowable(width="80%", thickness=1, color=colors.HexColor('#94a3b8'), spaceAfter=4),
                    Paragraph(f"<b>{s.get('label', 'Authorized Signature')}</b>", sub_style),
                    Paragraph(f"{settings.APP_NAME} Certified Staff", sub_style),
                ]
                sig_cells.append(sig_cell)

            sig_table = Table([sig_cells], colWidths=[col_w] * len(active_sigs))
            sig_table.setStyle(TableStyle([
                ('ALIGN', (0,0), (-1,-1), 'CENTER'),
                ('VALIGN', (0,0), (-1,-1), 'BOTTOM'),
            ]))
            story.append(KeepTogether([Spacer(1, 10), sig_table]))

    # ─── 7. FOOTER & DISCLAIMER SECTION ──────────────────────────────────────
    story.append(Spacer(1, 15))
    if footer_cfg.get('custom_text'):
        story.append(Paragraph(footer_cfg.get('custom_text'), sub_style))
        story.append(Spacer(1, 4))
    if footer_cfg.get('disclaimer_text'):
        story.append(Paragraph(f"<i>{footer_cfg.get('disclaimer_text')}</i>", sub_style))

    # Bottom Barcode / QR Code placement if position starts with 'bottom'
    if barcode_cfg.get('enabled', True) and barcode_cfg.get('position', '').startswith('bottom'):
        target_field = barcode_cfg.get('data_field', 'report_id')
        data_val = (report_data or {}).get(target_field, (report_data or {}).get('rx_number', f'{settings.APP_NAME}-REF-001'))
        b_flowable = generate_barcode_flowable(barcode_cfg.get('type', 'code128'), data_val)
        story.append(Spacer(1, 8))
        story.append(KeepTogether([b_flowable]))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
