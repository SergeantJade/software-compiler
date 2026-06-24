import os
import sys

def generate_pdf():
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    except ImportError:
        print("reportlab is not installed. Please run 'pip install reportlab' first.")
        sys.exit(1)

    pdf_filename = "Loom_Video_Script.pdf"
    doc = SimpleDocTemplate(
        pdf_filename,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )

    styles = getSampleStyleSheet()
    
    # Custom Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor('#4f46e5'), # Indigo-600
        spaceAfter=15
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#6b7280'), # Gray-500
        spaceAfter=25
    )

    h1_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#0f172a'), # Slate-900
        spaceBefore=12,
        spaceAfter=8,
        keepWithNext=True
    )

    show_label_style = ParagraphStyle(
        'ShowLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#b45309'), # Amber-700
    )

    show_text_style = ParagraphStyle(
        'ShowText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=12.5,
        textColor=colors.HexColor('#1f2937'), # Gray-800
    )

    say_label_style = ParagraphStyle(
        'SayLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#0d9488'), # Teal-600
    )

    say_text_style = ParagraphStyle(
        'SayText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#0f172a'),
    )

    normal_text = ParagraphStyle(
        'NormalText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#374151'),
        spaceAfter=10
    )

    story = []

    # Title & Subtitle
    story.append(Paragraph("Loom Presentation Video Script", title_style))
    story.append(Paragraph("AI Software Compiler — Demonstration & Architecture Walkthrough", subtitle_style))
    
    # Pre-recording setup
    story.append(Paragraph("Pre-Recording Checklist", h1_style))
    checklist_text = (
        "1. Open your browser to <b>http://localhost:3000</b>.<br/>"
        "2. In the top-left settings, check the <b>Offline Demo Mode</b> checkbox.<br/>"
        "3. Click the <b>Enterprise CRM</b> template under Task Templates (pre-fills the prompt).<br/>"
        "4. Click <b>Compile App</b> and wait for it to complete.<br/>"
        "5. In the right pane, ensure the <b>App Preview</b> tab is visible under USER role.<br/>"
        "6. Keep this screen ready before you click 'Record' on Loom."
    )
    story.append(Paragraph(checklist_text, normal_text))
    story.append(Spacer(1, 15))

    def make_section(title, show_text, say_text):
        elements = []
        elements.append(Paragraph(title, h1_style))
        
        # Grid layout for Show and Say
        data = [
            [Paragraph("WHAT TO SHOW:", show_label_style), Paragraph(show_text, show_text_style)],
            [Paragraph("WHAT TO SAY:", say_label_style), Paragraph(say_text, say_text_style)]
        ]
        
        t = Table(data, colWidths=[110, 420])
        t.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 10),
            ('TOPPADDING', (0,0), (-1,-1), 10),
            ('LEFTPADDING', (0,0), (-1,-1), 10),
            ('RIGHTPADDING', (0,0), (-1,-1), 10),
            ('BACKGROUND', (0,0), (1,0), colors.HexColor('#fffbeb')), # Amber block
            ('BACKGROUND', (0,1), (1,1), colors.HexColor('#f0fdfa')), # Teal block
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ]))
        
        elements.append(t)
        elements.append(Spacer(1, 20))
        return elements

    # Section 1: Intro
    story.extend(make_section(
        "Section 1: The Hook & Introduction (0:00 - 1:00)",
        "Show the compiled application dashboard. Point your mouse cursor at the <b>Live Application Runtime</b> panel on the right side.",
        "\"Hello everyone! My name is [Your Name], and today I am excited to present my project: the <b>AI Software Compiler</b>. "
        "The objective of this system is to bridge the gap between natural language and executable applications. "
        "Instead of just writing a simple text generator, I built a compiler that takes an open-ended user request—like "
        "building an enterprise CRM with role-based access—and compiles it into a strict, validated, and executable schema. "
        "To prove execution awareness, the system runs this compiled schema directly inside a browser-based React runtime simulator.\""
    ))

    # Section 2: Pipeline
    story.extend(make_section(
        "Section 2: The Multi-Stage Compiler Pipeline (1:00 - 2:30)",
        "Scroll down in the left-center panel to show the <b>Pipeline Stage Progression</b> logs (Intent Extraction, System Design, Schema Generation, Verification & Refinement, and Repair Engine).",
        "\"This is a system design and control problem, not just prompt engineering. A single, large prompt is highly "
        "unreliable. To solve this, my system breaks compilation into a multi-stage pipeline: "
        "1. <b>Intent Extraction</b>: This parses the raw user prompt to identify core features, metadata, and user roles. "
        "2. <b>System Design</b>: This maps out the database entities, pages layout, and the necessary REST API endpoints. "
        "3. <b>Schema Generation</b>: This generates four detailed JSON configurations: UI page trees, database tables, API methods, and access control rules. "
        "4. <b>Verification & Refinement</b>: This runs our custom semantic validator to ensure cross-layer consistency.\""
    ))

    # Section 3: Validation
    story.extend(make_section(
        "Section 3: Validation & The Localized Repair Engine (2:30 - 4:00)",
        "Click on the <b>Validators (0)</b> tab in the schemas panel on the right side to show the clean validation report.",
        "\"To guarantee that the compiled code is 100% executable, we enforce two layers of validation. First, the JSON "
        "structures are strictly typed using Zod. Second, we run a custom <b>Semantic Validator</b> that checks cross-layer references. "
        "For example, it verifies that every UI button that calls an API maps to a defined endpoint, and every API maps to a real "
        "database table and field. If validation fails, the system boots up our <b>Localized Repair Engine</b>. "
        "Instead of retrying from scratch, it sends the specific errors and broken sub-schema to the model to surgically patch the "
        "mistake. It runs up to 3 repair loops to guarantee structural integrity.\""
    ))

    # Section 4: Live Runtime
    story.extend(make_section(
        "Section 4: The Live Interactive Runtime (4:00 - 7:00)",
        "Click back to <b>App Preview</b> on the right side. <br/>"
        "1. Click on the <b>Contacts Directory</b> link in the side navigation.<br/>"
        "2. Fill out the 'Add New Lead' form (e.g. Bruce Wayne) and click <b>Add Lead</b>.<br/>"
        "3. Click the <b>Database Inspector</b> tab at the top and show the newly added row in the contacts table.<br/>"
        "4. Click the <b>API Logs</b> tab and click on the <b>POST /api/contacts</b> log to show the request and response JSON.<br/>"
        "5. Select the <b>ROLE</b> dropdown at the top and change it from <b>user</b> to <b>admin</b>. Point out the new <b>Deals Tracker</b> link in the navigation.",
        "\"Here, you can see the <b>Live Application Runtime</b>. It reads the generated schema and dynamically compiles it in the "
        "browser. It simulates an in-memory database initialized with mock data, routes API endpoints, and dynamically renders the "
        "layout and React components. <br/><br/>"
        "As I interact with the form to add a lead, you can see it submit immediately. "
        "In the Database Inspector, we can verify that the simulated database state updated reactively in real-time. "
        "The API Logs tab captures the exact HTTP traffic between the UI and API gateways, demonstrating full execution awareness. "
        "By changing the user role to Admin, the UI dynamically updates navigation permissions based on the Auth schema. "
        "Admin-only pages and features are securely exposed, while unauthorized requests trigger standard 403 Forbidden gates in the API logs.\""
    ))

    # Section 5: Evaluator
    story.extend(make_section(
        "Section 5: Evaluation Framework & Tradeoffs (7:00 - 8:30)",
        "Click on the <b>Evaluator Board</b> tab in the top header to show the benchmark metrics page.",
        "\"To verify system reliability under pressure, we built a dedicated <b>Evaluator Board</b>. It runs a benchmark "
        "dataset of 20 prompts—10 real product requests and 10 edge cases testing vague, conflicting, or incomplete instructions. "
        "We track overall success rate, average latency, and repair attempts. "
        "To balance quality, cost, and latency, the system defaults to Gemini 2.0 Flash for rapid processing. By leveraging "
        "structured JSON output modes and localized repair loops, we minimize token costs while maintaining 100% compilation accuracy.\""
    ))

    # Section 6: Conclusion
    story.extend(make_section(
        "Section 6: Conclusion (8:30 - 9:00)",
        "Bring your cursor back to the header of the AI Software Compiler.",
        "\"In conclusion, this project demonstrates how to transition AI from simple, unreliable text generators "
        "into predictable, compile-time checked software generators. Thank you for your time!\""
    ))

    doc.build(story)
    print("PDF generated successfully: Loom_Video_Script.pdf")

if __name__ == "__main__":
    generate_pdf()
