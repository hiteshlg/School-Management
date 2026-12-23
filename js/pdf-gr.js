/* ==========================================================================
   GR MODULE A4 PDF TEMPLATES — PORTRAIT (794x1123) & LANDSCAPE (1122x794)
   Reusable by both Module 3 (GR) and Module 6 (Reports Center).
   Strictly NO UI footer credits inside any PDF.
   ========================================================================== */
(function (global) {
  'use strict';

  function cell(inner, alignCls, extraStyle) {
    return '<div class="pdf-cell ' + (alignCls || '') + '" style="' + (extraStyle || '') + '">' + inner + '</div>';
  }

  function docHeaderHtml(school, lang, subtitle, logoUrl, compact) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compact ? '6px' : '10px') + ';margin-bottom:' + (compact ? '6px' : '10px') + ';">' +
      (logoUrl ? '<img src="' + logoUrl + '" style="width:' + (compact ? '46px' : '56px') + ';height:' + (compact ? '46px' : '56px') + ';object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:' + (compact ? '14.5px' : '17px') + ';font-weight:700;color:#1E3A5F;line-height:1.25;">' + esc(name) + '</div>' +
        (addr ? '<div style="font-size:10px;color:#475569;margin-top:1px;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9.5px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') + (school.gseb_index_no ? (' &bull; GSEB Index: ' + esc(school.gseb_index_no)) : '') + ' &bull; ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + esc(school.academic_year || '2026-27') + '</div>' +
        '<div style="margin-top:5px;display:inline-flex;align-items:center;justify-content:center;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.5px;font-weight:700;">' + esc(subtitle) + '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- 1. FILLED OR BLANK ADMISSION FORM (A4 PORTRAIT) ---------- */
  function buildAdmissionFormPage(stu, school, lang, logoUrl, photoUrl, isBlank) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const v = function (val) { return isBlank ? '&nbsp;' : esc(val || '—'); };
    const age = (!isBlank && stu && stu.dob) ? calc.calculateAgeAsOfJuly31(stu.dob, school.academic_year) : null;
    const dobW = (!isBlank && stu && stu.dob) ? calc.dobToWords(stu.dob, lang) : '';

    const secBar = function (txt) {
      return '<div style="background:#EEF4FA;color:#1E3A5F;font-weight:700;font-size:9.8px;padding:3px 8px;border:1px solid #94A3B8;border-bottom:none;margin-top:5px;">' + esc(txt) + '</div>';
    };
    const row4 = function (l1, v1, l2, v2) {
      return '<tr>' +
        '<td style="width:21%;background:#F8FAFC;font-weight:600;color:#334155;">' + cell(esc(l1), 'pdf-cell-left', 'min-height:22px;font-size:9.5px;padding:2px 6px;') + '</td>' +
        '<td style="width:29%;font-weight:700;">' + cell(v1, 'pdf-cell-left', 'min-height:22px;font-size:9.8px;padding:2px 6px;') + '</td>' +
        '<td style="width:21%;background:#F8FAFC;font-weight:600;color:#334155;">' + cell(esc(l2), 'pdf-cell-left', 'min-height:22px;font-size:9.5px;padding:2px 6px;') + '</td>' +
        '<td style="width:29%;font-weight:700;">' + cell(v2, 'pdf-cell-left', 'min-height:22px;font-size:9.8px;padding:2px 6px;') + '</td>' +
      '</tr>';
    };
    const row2 = function (l1, v1) {
      return '<tr>' +
        '<td style="width:21%;background:#F8FAFC;font-weight:600;color:#334155;">' + cell(esc(l1), 'pdf-cell-left', 'min-height:22px;font-size:9.5px;padding:2px 6px;') + '</td>' +
        '<td colspan="3" style="font-weight:600;">' + cell(v1, 'pdf-cell-left', 'min-height:22px;font-size:9.8px;padding:2px 6px;') + '</td>' +
      '</tr>';
    };

    const subtitle = isBlank
      ? (isGu ? 'પ્રવેશ અરજી ફોર્મ (ખાલી નમૂનો)' : 'STUDENT ADMISSION FORM (BLANK)')
      : (isGu ? 'વિદ્યાર્થી પ્રવેશ ફોર્મ — જનરલ રજીસ્ટર (GR)' : 'STUDENT ADMISSION FORM — GENERAL REGISTER (GR)');

    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');

    return '<div class="pdf-page" style="padding:18px 22px;"><div class="pdf-sheet" style="padding:14px 18px;">' +
      '<div style="display:flex;align-items:flex-start;gap:10px;">' +
        '<div style="flex:1;">' + docHeaderHtml(school, lang, subtitle, logoUrl, true) + '</div>' +
        '<div style="width:74px;height:88px;border:1.5px solid #1E3A5F;border-radius:6px;background:#F8FAFC;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:9px;color:#64748B;text-align:center;flex-shrink:0;">' +
          (!isBlank && photoUrl ? '<img src="' + photoUrl + '" style="width:100%;height:100%;object-fit:cover;" />' : (isGu ? 'પાસપોર્ટ<br/>ફોટો' : 'Passport<br/>Photo')) +
        '</div>' +
      '</div>' +

      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
        secBar(isGu ? '1. મૂળભૂત વિગત' : '1. Basic Details') +
        '<table class="pdf-table"><tbody>' +
          row4(isGu ? 'પૂરું નામ (ગુજ)' : 'Full Name (GU)', v(stu && stu.full_name_gu), isGu ? 'પૂરું નામ (અંગ્રેજી)' : 'Full Name (EN)', v(stu && stu.full_name_en)) +
          row4(isGu ? 'ધોરણ / વર્ગ' : 'Std / Div', isBlank ? '&nbsp;' : esc((stu.standard || '—') + ' - ' + (stu.division || '—') + (stu.stream ? ' (' + stu.stream + ')' : '')), isGu ? 'રોલ / જાતિ' : 'Roll / Gender', isBlank ? '&nbsp;' : esc((stu.roll_no || '—') + ' / ' + (stu.gender || '—'))) +
          row2(isGu ? 'પિતાનું પૂરું નામ' : "Father's Name", v(stu && stu.father_name)) +
        '</tbody></table>' +

        secBar(isGu ? '2. GR અને જન્મ વિગત' : '2. GR & Birth Details') +
        '<table class="pdf-table"><tbody>' +
          row4('GR No.', v(stu && stu.gr_no), isGu ? 'પ્રવેશ તારીખ' : 'Admission Date', isBlank ? '&nbsp;' : esc(calc.formatDisplayDate(stu.admission_date))) +
          row4(isGu ? 'જન્મ તારીખ' : 'Date of Birth', isBlank ? '&nbsp;' : esc(calc.formatDisplayDate(stu.dob)), isGu ? '31 જુલાઈ ઉંમર' : 'Age (31 July)', age ? esc(isGu ? age.gu : age.en) : (isBlank ? '&nbsp;' : '—')) +
          row2(isGu ? 'શબ્દોમાં જન્મ તારીખ' : 'DOB in Words', isBlank ? '&nbsp;' : esc(dobW || '—')) +
          row4(isGu ? 'જન્મ સ્થળ' : 'Birthplace', v(stu && stu.birth_place), isGu ? 'મૂળ વતન' : 'Native Place', v(stu && stu.native_place)) +
          row2(isGu ? 'અગાઉની શાળા' : 'Previous School', v(stu && stu.previous_school)) +
        '</tbody></table>' +

        secBar(isGu ? '3. ઓળખ નંબરો અને પરિવાર' : '3. Official IDs & Family') +
        '<table class="pdf-table"><tbody>' +
          row4(isGu ? '12-અંક ઓળખ નં.' : '12-Digit Govt ID', v(stu && stu.aadhaar_no), 'Child UID', v(stu && stu.child_uid)) +
          row4('APAAR / ABC ID', v(stu && stu.apaar_id), 'PEN ID (UDISE+)', v(stu && stu.pen_id)) +
          row4(isGu ? 'માતાનું નામ' : "Mother's Name", v(stu && stu.mother_full_name), isGu ? 'પિતાનો વ્યવસાય' : "Father's Occ.", v(stu && stu.father_occupation)) +
        '</tbody></table>' +

        secBar(isGu ? '4. સંપર્ક, જાતિ અને આરોગ્ય' : '4. Contact, Category & Health') +
        '<table class="pdf-table"><tbody>' +
          row4(isGu ? 'મોબાઇલ નં.' : 'Contact Mobile', v(stu && stu.contact_no), isGu ? 'માતાનો મોબાઇલ' : "Mother's Mobile", v(stu && stu.mother_mobile)) +
          row2(isGu ? 'સરનામું' : 'Address', isBlank ? '&nbsp;' : esc([stu.address, stu.village_city, stu.pincode].filter(Boolean).join(', ') || '—')) +
          row4(isGu ? 'કેટેગરી / જ્ઞાતિ' : 'Category / Caste', isBlank ? '&nbsp;' : esc((stu.category || '—') + ' / ' + (stu.caste || '—')), isGu ? 'ધર્મ / બ્લડ ગ્રુપ' : 'Religion / Blood', isBlank ? '&nbsp;' : esc((stu.religion || '—') + ' / ' + (stu.blood_group || '—'))) +
        '</tbody></table>' +

        secBar(isGu ? '5. બેંક, રેશન કાર્ડ અને બોર્ડ વિગત' : '5. Bank, Ration & Board Details') +
        '<table class="pdf-table"><tbody>' +
          row4(isGu ? 'બેંક / શાખા' : 'Bank / Branch', isBlank ? '&nbsp;' : esc((stu.bank_name || '—') + ' / ' + (stu.bank_branch || '—')), 'IFSC Code', v(stu && stu.ifsc_code)) +
          row4(isGu ? 'ખાતા નંબર' : 'Account No.', v(stu && stu.account_no), isGu ? 'રેશન કાર્ડ નં.' : 'Ration Card', v(stu && stu.ration_card_no)) +
          row4(isGu ? 'બોર્ડ બેઠક નં.' : 'Board Seat No.', v(stu && stu.board_seat_no), isGu ? 'બોર્ડ રજી. નં.' : 'Board Reg No.', v(stu && stu.board_reg_no)) +
        '</tbody></table>' +

        '<div style="margin-top:6px;padding:5px 8px;border:1px solid #CBD5E1;border-radius:6px;background:#F8FAFC;font-size:9px;color:#334155;"><strong>' +
          (isGu ? 'વાલીની બાંહેધરી: ' : 'Parent Declaration: ') + '</strong>' +
          (isGu ? 'ઉપર જણાવેલ તમામ વિગતો મારી જાણ મુજબ સાચી અને પૂર્ણ છે. શાળાના નિયમોનું પાલન કરવા હું બંધાયેલ છું.' : 'I declare that all details provided above are accurate and complete.') +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;padding-top:24px;font-size:10px;font-weight:700;color:#1E3A5F;">' +
        '<div style="border-top:1px solid #475569;padding-top:4px;text-align:center;">' + (isGu ? 'વાલીની સહી' : 'Parent Signature') + '</div>' +
        '<div style="border-top:1px solid #475569;padding-top:4px;text-align:center;">' + (isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign') + '</div>' +
        '<div style="border-top:1px solid #475569;padding-top:4px;text-align:center;">' + esc(pDesig) + '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 2. HORIZONTAL ID CARD & 8-UP A4 SHEET ---------- */
  function buildHorizontalIdCard(stu, school, lang, photoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const sName = pickBi(school.school_name_en, school.school_name_gu, 'School Name');
    const sAddr = pickBi(school.address_en, school.address_gu, '').slice(0, 36);
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const initials = (stu.full_name_en || stu.full_name_gu || 'ST').slice(0, 2).toUpperCase();

    return '<div style="width:336px;height:212px;border:1.6px solid #1E3A5F;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#FFFFFF;box-sizing:border-box;">' +
      '<div style="background:linear-gradient(90deg,#1E3A5F,#0F766E);color:#FFFFFF;padding:6px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
        '<div style="min-width:0;flex:1;">' +
          '<div style="font-size:10.5px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(sName) + '</div>' +
          '<div style="font-size:8px;color:#CCFBF1;margin-top:1px;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + esc(school.academic_year || '2026-27') + '</div>' +
        '</div>' +
        '<span style="font-size:8px;font-weight:700;background:#F59E0B;color:#FFFFFF;padding:2px 7px;border-radius:6px;white-space:nowrap;">ID CARD</span>' +
      '</div>' +
      '<div style="display:flex;gap:10px;padding:8px 10px;flex:1;align-items:center;">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:68px;flex-shrink:0;">' +
          '<div style="width:64px;height:76px;border-radius:6px;border:1px solid #94A3B8;overflow:hidden;background:#F1F5F9;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#64748B;">' +
            (photoUrl ? '<img src="' + photoUrl + '" style="width:100%;height:100%;object-fit:cover;" />' : esc(initials)) +
          '</div>' +
          (stu.blood_group ? '<span style="font-size:8.5px;font-weight:700;background:#FFE4E6;color:#BE123C;padding:1px 7px;border-radius:6px;">🩸 ' + esc(stu.blood_group) + '</span>' : '') +
        '</div>' +
        '<div style="flex:1;min-width:0;font-size:9.2px;line-height:1.38;">' +
          '<div style="font-size:11.5px;font-weight:700;color:#1E3A5F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(stu.full_name_gu || stu.full_name_en || '—') + '</div>' +
          (stu.full_name_en && stu.full_name_gu ? '<div style="font-size:8.8px;font-weight:600;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:3px;">' + esc(stu.full_name_en) + '</div>' : '') +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 6px;color:#0F172A;">' +
            '<div><strong>GR:</strong> ' + esc(stu.gr_no || '—') + '</div>' +
            '<div><strong>' + (isGu ? 'ધો.' : 'Std') + ':</strong> ' + esc(stu.standard + (stu.division ? '-' + stu.division : '')) + '</div>' +
            '<div><strong>DOB:</strong> ' + esc(calc.formatDisplayDate(stu.dob)) + '</div>' +
            '<div><strong>Mob:</strong> ' + esc(stu.contact_no || '—') + '</div>' +
          '</div>' +
          '<div style="margin-top:3px;font-size:8.2px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><strong>' + (isGu ? 'સરનામું: ' : 'Addr: ') + '</strong>' + esc([stu.address, stu.village_city].filter(Boolean).join(', ') || '—') + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:3px 10px;display:flex;justify-content:space-between;align-items:center;font-size:8px;color:#475569;">' +
        '<span>' + esc(sAddr) + '</span>' +
        '<span style="font-weight:700;color:#1E3A5F;">' + esc(pDesig) + '</span>' +
      '</div>' +
    '</div>';
  }

  function buildSingleIdCardPage(stu, school, lang, photoUrl) {
    return '<div class="pdf-page"><div style="padding:12px;border:1.5px dashed #94A3B8;border-radius:14px;">' +
      buildHorizontalIdCard(stu, school, lang, photoUrl) +
    '</div></div>';
  }

  function buildEightUpIdCardPages(students, photoMap, school, lang) {
    const pages = [];
    for (let i = 0; i < students.length; i += 8) {
      const chunk = students.slice(i, i + 8);
      pages.push({
        label: 'ID Cards Page ' + (Math.floor(i / 8) + 1),
        html: '<div class="pdf-page" style="padding:20px 24px;"><div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:12px;">' +
          '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:16px;justify-items:center;">' +
            chunk.map(function (s) {
              return '<div style="padding:4px;border:1px dashed #CBD5E1;border-radius:12px;">' +
                buildHorizontalIdCard(s, school, lang, photoMap[s.id] || '') +
              '</div>';
            }).join('') +
          '</div>' +
        '</div></div>'
      });
    }
    return pages;
  }

  /* ---------- 3. BONAFIDE CERTIFICATE (A4 PORTRAIT) ---------- */
  function buildBonafidePage(stu, school, lang, logoUrl, signUrl, photoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const today = calc.formatDisplayDate(new Date().toISOString().slice(0, 10));
    const dobW = calc.dobToWords(stu.dob, lang);
    const sName = pickBi(school.school_name_en, school.school_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');

    const bodyPara = isGu
      ? 'આથી પ્રમાણિત કરવામાં આવે છે કે કુમાર / કુમારી <strong>' + esc(stu.full_name_gu || stu.full_name_en) + '</strong> અમારી શાળાના શૈક્ષણિક વર્ષ <strong>' + esc(school.academic_year || '2026-27') + '</strong> માં ધોરણ <strong>' + esc(stu.standard) + (stu.stream ? (' (' + esc(stu.stream) + ')') : '') + '</strong> વર્ગ <strong>' + esc(stu.division || 'A') + '</strong> માં નિયમિત વિદ્યાર્થી તરીકે અભ્યાસ કરે છે. શાળાના જનરલ રજીસ્ટર (GR) નં. <strong>' + esc(stu.gr_no) + '</strong> મુજબ તેમની જન્મ તારીખ <strong>' + esc(calc.formatDisplayDate(stu.dob)) + '</strong> (શબ્દોમાં: <strong>' + esc(dobW || '—') + '</strong>) અને જાતિ <strong>' + esc(stu.caste || '—') + ' (' + esc(stu.category || '—') + ')</strong> છે. તેઓ સારું ચારિત્ર્ય ધરાવે છે.'
      : 'This is to certify that Master / Kumari <strong>' + esc(stu.full_name_en || stu.full_name_gu) + '</strong> is a bonafide student of this school studying in Standard <strong>' + esc(stu.standard) + (stu.stream ? (' (' + esc(stu.stream) + ')') : '') + '</strong> Division <strong>' + esc(stu.division || 'A') + '</strong> during the academic year <strong>' + esc(school.academic_year || '2026-27') + '</strong>. As per the School General Register (GR No. <strong>' + esc(stu.gr_no) + '</strong>), their Date of Birth is <strong>' + esc(calc.formatDisplayDate(stu.dob)) + '</strong> (in words: <strong>' + esc(dobW || '—') + '</strong>) and caste is <strong>' + esc(stu.caste || '—') + ' (' + esc(stu.category || '—') + ')</strong>. To the best of my knowledge, they bear a good moral character.';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:32px 34px;border:2px solid #1E3A5F;">' +
      docHeaderHtml(school, lang, isGu ? 'બોનાફાઈડ પ્રમાણપત્ર (BONAFIDE CERTIFICATE)' : 'BONAFIDE CERTIFICATE', logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;padding:8px 14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">' +
          '<span><strong>GR No.:</strong> ' + esc(stu.gr_no) + '</span>' +
          '<span><strong>' + (isGu ? 'તારીખ: ' : 'Date: ') + '</strong>' + esc(today) + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:20px;align-items:flex-start;">' +
          '<div style="flex:1;font-size:14.5px;line-height:2.05;text-align:justify;color:#0F172A;">' + bodyPara + '</div>' +
          (photoUrl ? '<img src="' + photoUrl + '" style="width:94px;height:112px;object-fit:cover;border-radius:8px;border:1.5px solid #1E3A5F;flex-shrink:0;" />' : '') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:32px;font-size:12px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:160px;text-align:center;border-top:1px dashed #64748B;padding-top:6px;">' + (isGu ? 'શાળાનો સિક્કો' : 'School Seal') + '</div>' +
        '<div style="width:220px;text-align:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:42px;max-width:160px;object-fit:contain;margin-bottom:4px;" />' : '<div style="height:36px;"></div>') +
          '<div style="border-top:1px solid #1E3A5F;padding-top:6px;">' + esc(pDesig) + '</div>' +
          '<div style="font-size:10px;font-weight:500;color:#475569;margin-top:2px;">' + esc(sName) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 4. BILINGUAL LEAVING CERTIFICATE (LC — EN TOP + GU BELOW) ---------- */
  function buildBilingualLcPage(stu, school, logoUrl, signUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const rows = calc.buildBilingualLcRows(stu);
    const issueDate = calc.formatDisplayDate(stu.leaving_date || new Date().toISOString().slice(0, 10));

    return '<div class="pdf-page" style="padding:18px 22px;"><div class="pdf-sheet" style="padding:16px 20px;border:2px solid #1E3A5F;">' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:8px;">' +
        (logoUrl ? '<img src="' + logoUrl + '" style="width:52px;height:52px;object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
        '<div style="flex:1;text-align:center;">' +
          '<div style="font-size:14.5px;font-weight:700;color:#1E3A5F;">' + esc(school.school_name_en || school.school_name_gu || 'SCHOOL NAME') + '</div>' +
          (school.school_name_gu ? '<div style="font-size:13.5px;font-weight:700;color:#0F766E;">' + esc(school.school_name_gu) + '</div>' : '') +
          '<div style="font-size:9.5px;color:#475569;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') + (school.gseb_index_no ? (' &bull; GSEB Index: ' + esc(school.gseb_index_no)) : '') + ' &bull; ' + esc(school.academic_year || '2026-27') + '</div>' +
          '<div style="margin-top:5px;display:inline-flex;flex-direction:column;padding:4px 16px;border-radius:8px;background:#EEF4FA;border:1.5px solid #1E3A5F;">' +
            '<span style="font-size:11.5px;font-weight:700;color:#1E3A5F;">SCHOOL LEAVING CERTIFICATE (LC)</span>' +
            '<span style="font-size:10.5px;font-weight:700;color:#0F766E;">શાળા છોડ્યાનું પ્રમાણપત્ર (LC)</span>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;padding:6px 12px;margin:8px 0;font-size:10.5px;font-weight:700;color:#0F172A;">' +
        '<span>LC No. / નં.: ' + esc(stu.lc_no || '—') + '</span>' +
        '<span>GR No. / નં.: ' + esc(stu.gr_no || '—') + '</span>' +
        '<span>Date / તારીખ: ' + esc(issueDate) + '</span>' +
      '</div>' +

      '<table class="pdf-table" style="flex:1;"><tbody>' +
        rows.map(function (r) {
          return '<tr>' +
            '<td style="width:42%;background:#F8FAFC;">' +
              cell('<div style="line-height:1.25;"><div style="font-weight:700;font-size:9.8px;color:#0F172A;">' + r.no + ' ' + esc(r.lEn) + '</div><div style="font-size:9.2px;color:#475569;">' + esc(r.lGu) + '</div></div>', 'pdf-cell-left', 'min-height:36px;padding:3px 8px;') +
            '</td>' +
            '<td style="width:58%;">' +
              cell('<div style="line-height:1.25;"><div style="font-weight:700;font-size:10.2px;color:#0F172A;">' + esc(r.vEn) + '</div><div style="font-size:9.8px;font-weight:600;color:#334155;">' + esc(r.vGu) + '</div></div>', 'pdf-cell-left', 'min-height:36px;padding:3px 8px;') +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table>' +

      '<div style="margin-top:8px;padding:5px 10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;text-align:center;font-size:9.2px;color:#334155;">' +
        '<div><strong>Certified that the above information is in accordance with the School General Register (GR).</strong></div>' +
        '<div>આથી પ્રમાણિત કરવામાં આવે છે કે ઉપરોક્ત વિગતો શાળાના જનરલ રજીસ્ટર (GR) મુજબ બરાબર છે.</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;align-items:end;padding-top:26px;font-size:10px;text-align:center;color:#1E3A5F;">' +
        '<div style="border-top:1px solid #334155;padding-top:4px;"><strong>Clerk Signature</strong><div style="font-size:9px;color:#475569;">ક્લાર્કની સહી</div></div>' +
        '<div style="border-top:1px solid #334155;padding-top:4px;"><strong>Class Teacher Sign</strong><div style="font-size:9px;color:#475569;">વર્ગ શિક્ષકની સહી</div></div>' +
        '<div>' + (signUrl ? '<img src="' + signUrl + '" style="max-height:32px;max-width:130px;object-fit:contain;margin-bottom:2px;" />' : '') +
          '<div style="border-top:1px solid #334155;padding-top:4px;"><strong>' + esc(school.principal_desig_en || 'Principal') + '</strong><div style="font-size:9px;color:#475569;">' + esc(school.principal_desig_gu || 'આચાર્યશ્રી') + '</div></div></div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 5. VAYPATRAK / GR LEDGER (A4 LANDSCAPE, 10 ROWS / PAGE) ---------- */
  function buildVaypatrakPages(students, school, lang, logoUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const sorted = (students || []).filter(function (s) { return s.status !== 'draft'; })
      .sort(function (a, b) { return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0); });
    const PER_PAGE = 10;
    const totalP = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
    const pages = [];

    for (let p = 0; p < totalP; p++) {
      const chunk = sorted.slice(p * PER_PAGE, (p + 1) * PER_PAGE);
      const rows = chunk.length ? chunk.map(function (s) {
        return '<tr>' +
          '<td>' + cell('<strong>' + esc(s.gr_no) + '</strong>', '', 'min-height:44px;font-size:10px;') + '</td>' +
          '<td>' + cell('<div><strong>' + esc(s.full_name_gu || '—') + '</strong><div style="font-size:8.5px;color:#475569;">' + esc(s.full_name_en || '') + '</div></div>', 'pdf-cell-left', 'min-height:44px;font-size:9.8px;') + '</td>' +
          '<td>' + cell(esc((s.religion || '—') + ' / ' + (s.caste || '—') + ' (' + (s.category || '—') + ')'), 'pdf-cell-left', 'min-height:44px;font-size:9.2px;') + '</td>' +
          '<td>' + cell('<div><strong>' + esc(calc.formatDisplayDate(s.dob)) + '</strong><div style="font-size:8.2px;color:#475569;">' + esc(calc.dobToWords(s.dob, lang)) + '</div></div>', 'pdf-cell-left', 'min-height:44px;font-size:9.2px;') + '</td>' +
          '<td>' + cell(esc(s.previous_school || '—'), 'pdf-cell-left', 'min-height:44px;font-size:9px;') + '</td>' +
          '<td>' + cell(esc(calc.formatDisplayDate(s.admission_date) + ' (Std ' + (s.admitted_std || s.standard) + ')'), '', 'min-height:44px;font-size:9px;') + '</td>' +
          '<td>' + cell(esc(s.leaving_date ? calc.formatDisplayDate(s.leaving_date) : '—'), '', 'min-height:44px;font-size:9px;') + '</td>' +
          '<td>' + cell(esc(s.leaving_reason || '—'), 'pdf-cell-left', 'min-height:44px;font-size:8.8px;') + '</td>' +
          '<td>' + cell('&nbsp;', '', 'min-height:44px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="9">' + cell(isGu ? 'કોઈ નોંધાયેલ વિદ્યાર્થી નથી.' : 'No registered students.', '', 'min-height:60px;') + '</td></tr>';

      pages.push({
        label: 'Vaypatrak Page ' + (p + 1) + '/' + totalP,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:14px 18px;">' +
          docHeaderHtml(school, lang, isGu ? 'વયપત્રક / જનરલ રજીસ્ટર (GR) લેજર બુક' : 'VAYPATRAK / GENERAL REGISTER (GR) LEDGER', logoUrl, true) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><colgroup><col style="width:5.5%"/><col style="width:18%"/><col style="width:12%"/><col style="width:16.5%"/><col style="width:13%"/><col style="width:11%"/><col style="width:8%"/><col style="width:10%"/><col style="width:6%"/></colgroup>' +
            '<thead><tr style="background:#1E3A5F;color:#FFFFFF;">' +
              '<th>' + cell('GR', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'ધર્મ / જાતિ' : 'Religion/Caste', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'જન્મ તારીખ' : 'Date of Birth', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'અગાઉની શાળા' : 'Prev School', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'પ્રવેશ તારીખ' : 'Admission', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'છોડ્યા તારીખ' : 'Leaving', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'કારણ' : 'Reason', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'સહી' : 'Sign', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:9.5px;color:#475569;font-weight:600;padding-top:6px;">' +
            '<span>' + (isGu ? 'કુલ નોંધાયેલ વિદ્યાર્થીઓ: ' : 'Total Registered: ') + sorted.length + '</span>' +
            '<span>' + (isGu ? 'પાનું ' : 'Page ') + (p + 1) + ' / ' + totalP + '</span>' +
          '</div>' +
        '</div></div>'
      });
    }
    return pages;
  }

  /* ---------- 6. INWARD - OUTWARD REGISTER PDF (A4 PORTRAIT) ---------- */
  function buildInwardOutwardPage(students, school, ay, lang, logoUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const io = calc.computeInwardOutward(students, ay);

    return '<div class="pdf-page"><div class="pdf-sheet">' +
      docHeaderHtml(school, lang, (isGu ? 'આવક-જાવક રજીસ્ટર (' : 'INWARD-OUTWARD REGISTER (') + ay + ')', logoUrl, true) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;">' +
        '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th>' + cell(isGu ? '1લી જૂન સંખ્યા' : '1st June Opening', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'કુલ આવક (+)' : 'Total Inward (+)', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'કુલ જાવક (-)' : 'Total Outward (-)', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'હાલની સંખ્યા (=)' : 'Current Strength (=)', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody><tr>' +
          '<td>' + cell('<strong>' + io.openingStrength + '</strong>', '', 'font-size:14px;') + '</td>' +
          '<td>' + cell('<strong style="color:#15803D;">+' + io.inwardCount + '</strong>', '', 'font-size:14px;') + '</td>' +
          '<td>' + cell('<strong style="color:#BE123C;">-' + io.outwardCount + '</strong>', '', 'font-size:14px;') + '</td>' +
          '<td>' + cell('<strong style="color:#1E3A5F;">' + io.currentStrength + '</strong>', '', 'font-size:14px;') + '</td>' +
        '</tr></tbody></table>' +

        '<div style="font-size:11px;font-weight:700;color:#15803D;">' + (isGu ? 'આવક (નવા પ્રવેશ) યાદી: ' : 'Inward Admissions List: ') + io.inwardStudents.length + '</div>' +
        '<table class="pdf-table"><thead><tr style="background:#F0FDF4;">' +
          '<th style="width:14%;">' + cell('GR No.', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:48%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:18%;">' + cell(isGu ? 'ધોરણ' : 'Std', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:20%;">' + cell(isGu ? 'પ્રવેશ તારીખ' : 'Adm Date', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' +
          (io.inwardStudents.slice(0, 12).map(function (s) {
            return '<tr><td>' + cell(esc(s.gr_no)) + '</td><td>' + cell(esc(isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)), 'pdf-cell-left') + '</td><td>' + cell(esc(s.standard + (s.division ? '-' + s.division : ''))) + '</td><td>' + cell(esc(calc.formatDisplayDate(s.admission_date))) + '</td></tr>';
          }).join('') || '<tr><td colspan="4">' + cell('—') + '</td></tr>') +
        '</tbody></table>' +

        '<div style="font-size:11px;font-weight:700;color:#BE123C;">' + (isGu ? 'જાવક (LC / કમી) યાદી: ' : 'Outward LC / Left List: ') + io.outwardStudents.length + '</div>' +
        '<table class="pdf-table"><thead><tr style="background:#FFF1F2;">' +
          '<th style="width:14%;">' + cell('GR No.', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:40%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:22%;">' + cell('LC No.', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:24%;">' + cell(isGu ? 'છોડ્યાની તારીખ' : 'Leaving Date', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' +
          (io.outwardStudents.slice(0, 10).map(function (s) {
            return '<tr><td>' + cell(esc(s.gr_no)) + '</td><td>' + cell(esc(isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)), 'pdf-cell-left') + '</td><td>' + cell(esc(s.lc_no || '—')) + '</td><td>' + cell(esc(calc.formatDisplayDate(s.leaving_date))) + '</td></tr>';
          }).join('') || '<tr><td colspan="4">' + cell('—') + '</td></tr>') +
        '</tbody></table>' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;padding-top:24px;"><div style="width:200px;border-top:1px solid #1E3A5F;padding-top:5px;text-align:center;font-size:11px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal')) + '</div></div>' +
    '</div></div>';
  }

  /* ---------- 7. GR TARIJ 3-PAGE PACK (A4 PORTRAIT) ---------- */
  function buildTarijPages(students, school, ay, overrideRow, lang, mode, cutoffMode, logoUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const tj = calc.computeTarij(students, ay, overrideRow, cutoffMode);
    const g = tj.grTarij.byGender;
    const cutDisp = calc.formatDisplayDate(tj.grTarij.cutoffDateIso);
    const signFooter = '<div style="display:flex;justify-content:space-between;padding-top:24px;font-size:10.5px;font-weight:700;color:#1E3A5F;"><div style="width:190px;border-top:1px solid #334155;padding-top:5px;text-align:center;">' + (isGu ? 'તૈયાર કરનારની સહી' : 'Prepared By') + '</div><div style="width:190px;border-top:1px solid #334155;padding-top:5px;text-align:center;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal')) + '</div></div>';
    const pages = [];

    if (mode === 'all' || mode === 'class_stream') {
      pages.push({
        label: 'Tarij — Class & Stream',
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          docHeaderHtml(school, lang, (isGu ? 'ધોરણ અને પ્રવાહ મુજબ સંખ્યા (' : 'CLASS & STREAM STRENGTH (') + ay + ')', logoUrl, false) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
              '<th style="width:46%;">' + cell(isGu ? 'ધોરણ / પ્રવાહ' : 'Class & Stream', 'pdf-cell-left', 'color:#FFF;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(isGu ? 'કુમાર' : 'Boys', '', 'color:#FFF;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(isGu ? 'કન્યા' : 'Girls', '', 'color:#FFF;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(isGu ? 'કુલ' : 'Total', '', 'color:#FFF;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' +
            tj.classStreamRows.map(function (r) {
              return '<tr><td>' + cell(esc(isGu ? r.gu : r.en), 'pdf-cell-left', 'font-weight:600;') + '</td><td>' + cell(r.boys) + '</td><td>' + cell(r.girls) + '</td><td>' + cell('<strong>' + r.total + '</strong>') + '</td></tr>';
            }).join('') +
            '<tr style="background:#EEF4FA;font-weight:700;"><td>' + cell(isGu ? 'કુલ સરવાળો' : 'Grand Total', 'pdf-cell-right') + '</td><td>' + cell(tj.activeBoys) + '</td><td>' + cell(tj.activeGirls) + '</td><td>' + cell('<strong style="color:#1E3A5F;">' + tj.activeTotal + '</strong>') + '</td></tr>' +
            '</tbody></table>' +
          '</div>' + signFooter +
        '</div></div>'
      });
    }

    if (mode === 'all' || mode === 'gr_tarij') {
      const tRow = function (no, lbl, obj, bg) {
        return '<tr style="background:' + (bg || '#FFFFFF') + ';">' +
          '<td>' + cell(no, '', 'font-size:10px;min-height:24px;') + '</td>' +
          '<td>' + cell(esc(lbl), 'pdf-cell-left', 'font-size:10px;min-height:24px;') + '</td>' +
          '<td>' + cell(obj.boys, '', 'font-size:10.5px;font-weight:600;min-height:24px;') + '</td>' +
          '<td>' + cell(obj.girls, '', 'font-size:10.5px;font-weight:600;min-height:24px;') + '</td>' +
          '<td>' + cell('<strong>' + obj.total + '</strong>', '', 'font-size:10.5px;min-height:24px;') + '</td>' +
        '</tr>';
      };
      pages.push({
        label: 'GR Tarij (' + cutDisp + ')',
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          docHeaderHtml(school, lang, (isGu ? 'GR તારીજ (' + ay + ' • ' + cutDisp + ' સુધી)' : 'GR TARIJ (' + ay + ' • Up to ' + cutDisp + ')'), logoUrl, false) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><colgroup><col style="width:8%"/><col style="width:56%"/><col style="width:12%"/><col style="width:12%"/><col style="width:12%"/></colgroup>' +
            '<thead><tr style="background:#1E3A5F;color:#FFF;">' +
              '<th>' + cell(isGu ? 'ક્રમ' : 'Sr', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'વિગત' : 'Particulars', 'pdf-cell-left', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'કુમાર' : 'Boys', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'કન્યા' : 'Girls', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'કુલ' : 'Total', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' +
              '<tr style="background:#EEF4FA;"><td colspan="5">' + cell('<strong>' + (isGu ? '1. દાખલ (પ્રવેશ) ની વિગત' : '1. Admissions (Additions)') + '</strong>', 'pdf-cell-left', 'min-height:24px;color:#1E3A5F;') + '</td></tr>' +
              tRow('1', isGu ? 'ગત વર્ષની વાર્ષિક નિરીક્ષણ સંખ્યા (1લી જૂન)' : 'Opening Strength (1st June)', g.opening) +
              tRow('2', isGu ? 'વાલીની અરજી / સર્ટીથી દાખલ સંખ્યા' : 'Admissions via Parental Application', g.parentApplication) +
              tRow('3', isGu ? 'અન્ય શાળાના LC થી દાખલ સંખ્યા' : 'Admissions via Other School LC', g.otherSchoolLc) +
              tRow('4', isGu ? 'RTE / વય મર્યાદાથી સીધા દાખલ' : 'RTE / Age-Limit Direct Admissions', g.rteAgeLimit) +
              tRow('A', isGu ? 'કુલ જમા સંખ્યા (1+2+3+4)' : 'Gross Total Strength (A)', g.grossTotal, '#F1F5F9') +
              '<tr style="background:#FFF1F2;"><td colspan="5">' + cell('<strong>' + (isGu ? '2. કમી (બાદબાકી) ની વિગત' : '2. Reductions (Subtractions)') + '</strong>', 'pdf-cell-left', 'min-height:24px;color:#BE123C;') + '</td></tr>' +
              tRow('1', isGu ? 'LC (શાળા છોડ્યાનું પ્રમાણપત્ર) થી કમી' : 'Reduced via Leaving Certificate (LC)', g.lcIssued) +
              tRow('2', isGu ? 'સતત ગેરહાજરીથી નામ કમી' : 'Removed due to Continuous Absence', g.continuousAbsence) +
              tRow('3', isGu ? 'અવસાન / આકસ્મિક કારણ' : 'Death / Accidental Cause', g.deathAccidental) +
              tRow('4', isGu ? 'અન્ય / ડ્રોપઆઉટ' : 'Other / Dropout', g.dropout) +
              tRow('B', isGu ? 'કુલ કમી સંખ્યા (1+2+3+4)' : 'Total Reductions (B)', g.totalReductions, '#F1F5F9') +
              tRow('=', isGu ? 'ચાલુ વર્ષના નિરીક્ષણ સમયની ચોખ્ખી સંખ્યા (A - B)' : 'Net Inspection Strength (A - B)', g.netInspectionStrength, '#ECFDF5') +
            '</tbody></table>' +
          '</div>' + signFooter +
        '</div></div>'
      });
    }

    if (mode === 'all' || mode === 'category') {
      pages.push({
        label: 'Tarij — Category Matrix',
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          docHeaderHtml(school, lang, (isGu ? 'જાતિવાર સંખ્યા મેટ્રિક્સ (' : 'CATEGORY-WISE STRENGTH MATRIX (') + ay + ')', logoUrl, false) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
              '<th>' + cell(isGu ? 'ધોરણ' : 'Std', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th>' + cell('SC B', '', 'color:#FFF;font-size:9.5px;') + '</th><th>' + cell('SC G', '', 'color:#FFF;font-size:9.5px;') + '</th>' +
              '<th>' + cell('ST B', '', 'color:#FFF;font-size:9.5px;') + '</th><th>' + cell('ST G', '', 'color:#FFF;font-size:9.5px;') + '</th>' +
              '<th>' + cell('OBC B', '', 'color:#FFF;font-size:9.5px;') + '</th><th>' + cell('OBC G', '', 'color:#FFF;font-size:9.5px;') + '</th>' +
              '<th>' + cell('GEN B', '', 'color:#FFF;font-size:9.5px;') + '</th><th>' + cell('GEN G', '', 'color:#FFF;font-size:9.5px;') + '</th>' +
              '<th>' + cell(isGu ? 'કુમાર' : 'Tot B', '', 'color:#FFF;font-size:9.5px;') + '</th><th>' + cell(isGu ? 'કન્યા' : 'Tot G', '', 'color:#FFF;font-size:9.5px;') + '</th>' +
              '<th>' + cell(isGu ? 'કુલ' : 'Total', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' +
            tj.categoryMatrix.map(function (r) {
              return '<tr><td>' + cell('<strong>' + (isGu ? 'ધો. ' : 'Std ') + r.standard + '</strong>') + '</td>' +
                '<td>' + cell(r.scB) + '</td><td>' + cell(r.scG) + '</td><td>' + cell(r.stB) + '</td><td>' + cell(r.stG) + '</td>' +
                '<td>' + cell(r.obcB) + '</td><td>' + cell(r.obcG) + '</td><td>' + cell(r.genB) + '</td><td>' + cell(r.genG) + '</td>' +
                '<td>' + cell('<strong>' + r.totalBoys + '</strong>') + '</td><td>' + cell('<strong>' + r.totalGirls + '</strong>') + '</td>' +
                '<td>' + cell('<strong style="color:#1E3A5F;">' + r.total + '</strong>') + '</td></tr>';
            }).join('') +
            '<tr style="background:#EEF4FA;font-weight:700;"><td>' + cell(isGu ? 'કુલ' : 'Total') + '</td>' +
              '<td>' + cell(tj.categoryCounts.SC.boys) + '</td><td>' + cell(tj.categoryCounts.SC.girls) + '</td>' +
              '<td>' + cell(tj.categoryCounts.ST.boys) + '</td><td>' + cell(tj.categoryCounts.ST.girls) + '</td>' +
              '<td>' + cell(tj.categoryCounts.OBC.boys) + '</td><td>' + cell(tj.categoryCounts.OBC.girls) + '</td>' +
              '<td>' + cell(tj.categoryCounts.GEN.boys) + '</td><td>' + cell(tj.categoryCounts.GEN.girls) + '</td>' +
              '<td>' + cell(tj.activeBoys) + '</td><td>' + cell(tj.activeGirls) + '</td>' +
              '<td>' + cell('<strong style="color:#1E3A5F;">' + tj.activeTotal + '</strong>') + '</td></tr>' +
            '</tbody></table>' +
          '</div>' + signFooter +
        '</div></div>'
      });
    }

    return pages;
  }

  /* ---------- 8. CHARACTER CERTIFICATE (ચારિત્ર્ય પ્રમાણપત્ર — A4 PORTRAIT) ---------- */
  function buildCharacterCertPage(stu, school, lang, logoUrl, signUrl, photoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const today = calc.formatDisplayDate(new Date().toISOString().slice(0, 10));
    const sName = pickBi(school.school_name_en, school.school_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const stNm = isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu);
    const stdTxt = stu.standard + (stu.stream ? (' (' + stu.stream + ')') : '') + (stu.division ? ('-' + stu.division) : '');

    const para = isGu
      ? 'આથી પ્રમાણિત કરવામાં આવે છે કે કુમાર / કુમારી <strong>' + esc(stNm) + '</strong> (પિતાનું નામ: <strong>' + esc(stu.father_name || '—') + '</strong>), જનરલ રજીસ્ટર (GR) નં. <strong>' + esc(stu.gr_no) + '</strong>, અમારી શાળાના શૈક્ષણિક વર્ષ <strong>' + esc(school.academic_year || '2026-27') + '</strong> માં ધોરણ <strong>' + esc(stdTxt) + '</strong> ના વિદ્યાર્થી ' + (stu.status === 'active' ? 'છે' : 'હતા') + '. અમારી જાણ અને શાળાના રેકોર્ડ મુજબ તેમનું વર્તન શિસ્તબદ્ધ અને <strong>ઉત્તમ ચારિત્ર્ય (Good Moral Character)</strong> ધરાવે છે. અમે તેમના ઉજ્જવળ ભવિષ્ય માટે શુભેચ્છા પાઠવીએ છીએ.'
      : 'This is to certify that Master / Kumari <strong>' + esc(stNm) + '</strong> (Son/Daughter of <strong>' + esc(stu.father_name || '—') + '</strong>), General Register (GR) No. <strong>' + esc(stu.gr_no) + '</strong>, ' + (stu.status === 'active' ? 'is' : 'was') + ' a student of this school in Standard <strong>' + esc(stdTxt) + '</strong> during the academic year <strong>' + esc(school.academic_year || '2026-27') + '</strong>. To the best of my knowledge and as per school records, their conduct has been disciplined and they bear a <strong>Good Moral Character</strong>. We wish them every success in future endeavours.';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:32px 34px;border:2px solid #1E3A5F;">' +
      docHeaderHtml(school, lang, isGu ? 'ચારિત્ર્ય પ્રમાણપત્ર (CHARACTER CERTIFICATE)' : 'CHARACTER CERTIFICATE', logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;padding:8px 14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">' +
          '<span><strong>GR No.:</strong> ' + esc(stu.gr_no) + '</span>' +
          '<span><strong>' + (isGu ? 'તારીખ: ' : 'Date: ') + '</strong>' + esc(today) + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:20px;align-items:flex-start;">' +
          '<div style="flex:1;font-size:14.5px;line-height:2.05;text-align:justify;color:#0F172A;">' + para + '</div>' +
          (photoUrl ? '<img src="' + photoUrl + '" style="width:94px;height:112px;object-fit:cover;border-radius:8px;border:1.5px solid #1E3A5F;flex-shrink:0;" />' : '') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:32px;font-size:12px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:160px;text-align:center;border-top:1px dashed #64748B;padding-top:6px;">' + (isGu ? 'શાળાનો સિક્કો' : 'School Seal') + '</div>' +
        '<div style="width:220px;text-align:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:42px;max-width:160px;object-fit:contain;margin-bottom:4px;" />' : '<div style="height:36px;"></div>') +
          '<div style="border-top:1px solid #1E3A5F;padding-top:6px;">' + esc(pDesig) + '</div>' +
          '<div style="font-size:10px;font-weight:500;color:#475569;margin-top:2px;">' + esc(sName) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 9. STUDY CERTIFICATE (અભ્યાસ પ્રમાણપત્ર — A4 PORTRAIT) ---------- */
  function buildStudyCertPage(stu, school, lang, logoUrl, signUrl, photoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const today = calc.formatDisplayDate(new Date().toISOString().slice(0, 10));
    const sName = pickBi(school.school_name_en, school.school_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const stNm = isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu);

    const para = isGu
      ? 'આથી પ્રમાણિત કરવામાં આવે છે કે કુમાર / કુમારી <strong>' + esc(stNm) + '</strong> (GR નં. <strong>' + esc(stu.gr_no) + '</strong>, પ્રવેશ તારીખ: <strong>' + esc(calc.formatDisplayDate(stu.admission_date)) + '</strong>) અમારી શાળામાં શૈક્ષણિક વર્ષ <strong>' + esc(school.academic_year || '2026-27') + '</strong> દરમિયાન ધોરણ <strong>' + esc(stu.standard + (stu.stream ? (' (' + stu.stream + ')') : '')) + '</strong> વર્ગ <strong>' + esc(stu.division || 'A') + '</strong> માં નિયમિત વિદ્યાર્થી તરીકે અભ્યાસ ' + (stu.status === 'active' ? 'કરે છે' : 'કરતા હતા') + '. આ પ્રમાણપત્ર વિદ્યાર્થીની અરજી અનુસાર શિષ્યવૃત્તિ / બસ પાસ / શૈક્ષણિક હેતુ માટે આપવામાં આવેલ છે.'
      : 'This is to certify that Master / Kumari <strong>' + esc(stNm) + '</strong> (GR No. <strong>' + esc(stu.gr_no) + '</strong>, Date of Admission: <strong>' + esc(calc.formatDisplayDate(stu.admission_date)) + '</strong>) ' + (stu.status === 'active' ? 'is currently studying' : 'studied') + ' as a regular student in Standard <strong>' + esc(stu.standard + (stu.stream ? (' (' + stu.stream + ')') : '')) + '</strong> Division <strong>' + esc(stu.division || 'A') + '</strong> during the academic year <strong>' + esc(school.academic_year || '2026-27') + '</strong>. This certificate is issued upon request for scholarship, bus pass, or academic verification purposes.';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:32px 34px;border:2px solid #1E3A5F;">' +
      docHeaderHtml(school, lang, isGu ? 'અભ્યાસ પ્રમાણપત્ર (STUDY CERTIFICATE)' : 'STUDY CERTIFICATE', logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:20px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;padding:8px 14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">' +
          '<span><strong>GR No.:</strong> ' + esc(stu.gr_no) + '</span>' +
          '<span><strong>' + (isGu ? 'તારીખ: ' : 'Date: ') + '</strong>' + esc(today) + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:20px;align-items:flex-start;">' +
          '<div style="flex:1;font-size:14.5px;line-height:2.0;text-align:justify;color:#0F172A;">' + para + '</div>' +
          (photoUrl ? '<img src="' + photoUrl + '" style="width:94px;height:112px;object-fit:cover;border-radius:8px;border:1.5px solid #1E3A5F;flex-shrink:0;" />' : '') +
        '</div>' +
        '<table class="pdf-table"><tbody>' +
          '<tr><td style="width:36%;background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left') + '</td><td>' + cell(esc(stNm), 'pdf-cell-left', 'font-weight:700;') + '</td></tr>' +
          '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'ધોરણ / વર્ગ / રોલ નં.' : 'Std / Div / Roll', 'pdf-cell-left') + '</td><td>' + cell(esc((stu.standard || '—') + '-' + (stu.division || 'A') + (stu.roll_no ? (' (Roll ' + stu.roll_no + ')') : '')), 'pdf-cell-left') + '</td></tr>' +
          '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'જન્મ તારીખ' : 'Date of Birth', 'pdf-cell-left') + '</td><td>' + cell(esc(calc.formatDisplayDate(stu.dob)), 'pdf-cell-left') + '</td></tr>' +
          '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell('PEN / Child UID / APAAR', 'pdf-cell-left') + '</td><td>' + cell(esc((stu.pen_id || '—') + ' / ' + (stu.child_uid || '—') + ' / ' + (stu.apaar_id || '—')), 'pdf-cell-left') + '</td></tr>' +
        '</tbody></table>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:26px;font-size:12px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:160px;text-align:center;border-top:1px dashed #64748B;padding-top:6px;">' + (isGu ? 'શાળાનો સિક્કો' : 'School Seal') + '</div>' +
        '<div style="width:220px;text-align:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:42px;max-width:160px;object-fit:contain;margin-bottom:4px;" />' : '<div style="height:36px;"></div>') +
          '<div style="border-top:1px solid #1E3A5F;padding-top:6px;">' + esc(pDesig) + '</div>' +
          '<div style="font-size:10px;font-weight:500;color:#475569;margin-top:2px;">' + esc(sName) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 10. GR DOB & CASTE EXTRACT (જન્મ તારીખ અને જાતિ ઉતારો — A4 PORTRAIT) ---------- */
  function buildDobCasteExtractPage(stu, school, lang, logoUrl, signUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const today = calc.formatDisplayDate(new Date().toISOString().slice(0, 10));
    const sName = pickBi(school.school_name_en, school.school_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const dobW = calc.dobToWords(stu.dob, lang);

    const rows = [
      [isGu ? 'જનરલ રજીસ્ટર (GR) નંબર' : 'General Register (GR) No.', stu.gr_no || '—'],
      [isGu ? 'વિદ્યાર્થીનું પૂરું નામ (ગુજરાતી)' : 'Full Name (Gujarati)', stu.full_name_gu || '—'],
      [isGu ? 'વિદ્યાર્થીનું પૂરું નામ (અંગ્રેજી)' : 'Full Name (English)', stu.full_name_en || '—'],
      [isGu ? 'પિતાનું પૂરું નામ' : "Father's Full Name", stu.father_name || '—'],
      [isGu ? 'માતાનું પૂરું નામ' : "Mother's Full Name", stu.mother_full_name || '—'],
      [isGu ? 'જન્મ તારીખ (અંકમાં)' : 'Date of Birth (in Figures)', calc.formatDisplayDate(stu.dob)],
      [isGu ? 'જન્મ તારીખ (શબ્દોમાં)' : 'Date of Birth (in Words)', dobW || '—'],
      [isGu ? 'જન્મ સ્થળ / મૂળ વતન' : 'Birthplace / Native Place', [stu.birth_place, stu.native_place].filter(Boolean).join(' / ') || '—'],
      [isGu ? 'ધર્મ અને જાતિ (કેટેગરી)' : 'Religion & Caste (Category)', (stu.religion || '—') + ' / ' + (stu.caste || '—') + ' (' + (stu.category || '—') + ')'],
      [isGu ? 'શાળામાં પ્રવેશ તારીખ અને ધોરણ' : 'Date of Admission & Std', calc.formatDisplayDate(stu.admission_date) + ' — Std ' + (stu.admitted_std || stu.standard || '—')],
      [isGu ? 'હાલનું / છેલ્લું ધોરણ' : 'Current / Last Standard', 'Std ' + (stu.standard || '—') + (stu.stream ? (' (' + stu.stream + ')') : '') + ' — Div ' + (stu.division || 'A')],
      [isGu ? 'અગાઉની શાળા' : 'Previous School', stu.previous_school || '—']
    ];

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:26px 28px;border:2px solid #1E3A5F;">' +
      docHeaderHtml(school, lang, isGu ? 'જનરલ રજીસ્ટર (GR) ઉતારો — જન્મ તારીખ અને જાતિ' : 'GENERAL REGISTER (GR) EXTRACT — DOB & CASTE', logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12px;padding:7px 12px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">' +
          '<span><strong>GR No.:</strong> ' + esc(stu.gr_no) + '</span>' +
          '<span><strong>' + (isGu ? 'ઉતારો આપ્યા તારીખ: ' : 'Issue Date: ') + '</strong>' + esc(today) + '</span>' +
        '</div>' +
        '<table class="pdf-table"><tbody>' +
          rows.map(function (r, idx) {
            return '<tr>' +
              '<td style="width:7%;background:#F8FAFC;font-weight:700;">' + cell(String(idx + 1), '', 'min-height:30px;font-size:10px;') + '</td>' +
              '<td style="width:38%;background:#F8FAFC;font-weight:700;">' + cell(esc(r[0]), 'pdf-cell-left', 'min-height:30px;font-size:10.5px;') + '</td>' +
              '<td style="width:55%;">' + cell(esc(r[1]), 'pdf-cell-left', 'min-height:30px;font-size:10.8px;font-weight:700;color:#0F172A;') + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table>' +
        '<div style="padding:8px 12px;border:1px solid #CBD5E1;border-radius:8px;background:#F0FDFA;font-size:11px;text-align:center;font-weight:600;color:#0B5D57;">' +
          (isGu ? 'આથી પ્રમાણિત કરવામાં આવે છે કે ઉપરોક્ત તમામ વિગતો શાળાના અસલ જનરલ રજીસ્ટર (GR) મુજબ ખરી અને સાચી છે.' : 'Certified that the above extract is a true and correct copy from the Original School General Register (GR).') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:24px;font-size:11.5px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:160px;text-align:center;border-top:1px dashed #64748B;padding-top:5px;">' + (isGu ? 'તૈયાર કરનાર / ક્લાર્ક' : 'Prepared By / Clerk') + '</div>' +
        '<div style="width:220px;text-align:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:38px;max-width:150px;object-fit:contain;margin-bottom:3px;" />' : '<div style="height:32px;"></div>') +
          '<div style="border-top:1px solid #1E3A5F;padding-top:5px;">' + esc(pDesig) + '</div>' +
          '<div style="font-size:9.5px;font-weight:500;color:#475569;margin-top:2px;">' + esc(sName) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 11. TRANSFER / MIGRATION RECOMMENDATION LETTER (A4 PORTRAIT) ---------- */
  function buildTransferLetterPage(stu, school, lang, logoUrl, signUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const today = calc.formatDisplayDate(new Date().toISOString().slice(0, 10));
    const sName = pickBi(school.school_name_en, school.school_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const stNm = isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu);

    const bodyTxt = isGu
      ? 'પ્રતિ,\nસંબંધિત શાળાના આચાર્યશ્રી / પ્રવેશ અધિકારીશ્રી,\n\nવિષય: વિદ્યાર્થી ફેરબદલી / માઇગ્રેશન તથા બાકી લેણાં ન હોવા અંગેનું પ્રમાણપત્ર.\n\nસવિનય જણાવવાનું કે કુમાર / કુમારી ' + stNm + ' (GR નં. ' + (stu.gr_no || '—') + ', PEN ID: ' + (stu.pen_id || '—') + ', જન્મ તારીખ: ' + calc.formatDisplayDate(stu.dob) + ') અમારી શાળાના શૈક્ષણિક વર્ષ ' + (school.academic_year || '2026-27') + ' માં ધોરણ ' + (stu.standard || '—') + (stu.stream ? (' (' + stu.stream + ')') : '') + ' માં અભ્યાસ કરે છે.\n\nવાલીની અરજી અનુસાર તેઓ અન્ય શાળા / સંસ્થામાં પ્રવેશ મેળવવા ઇચ્છે છે. શાળાના રેકોર્ડ મુજબ વિદ્યાર્થીની કોઈ ફી, પુસ્તકાલય પુસ્તક કે અન્ય કોઈ લેણાં બાકી નથી (No Dues). અન્ય શાળામાં પ્રવેશ મળ્યેથી નિયમાનુસાર સત્તાવાર શાળા છોડ્યાનું પ્રમાણપત્ર (LC) તથા UDISE+ ઓનલાઈન ટ્રાન્સફર આપવામાં આવશે.'
      : 'To,\nThe Principal / Admission Authority,\n\nSubject: Transfer / Migration Recommendation & No-Dues Confirmation.\n\nThis is to certify that Master / Kumari ' + stNm + ' (GR No.: ' + (stu.gr_no || '—') + ', PEN ID: ' + (stu.pen_id || '—') + ', DOB: ' + calc.formatDisplayDate(stu.dob) + ') is enrolled in Standard ' + (stu.standard || '—') + (stu.stream ? (' (' + stu.stream + ')') : '') + ' during the academic year ' + (school.academic_year || '2026-27') + '.\n\nAs requested by the parent/guardian for admission to another institution, it is confirmed that there are NO DUES pending against the student regarding library books or school records. Upon admission confirmation, the official Leaving Certificate (LC) and UDISE+ online transfer will be issued as per Gujarat Education Department norms.';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:30px 34px;border:2px solid #1E3A5F;">' +
      docHeaderHtml(school, lang, isGu ? 'શાળા ફેરબદલી / માઇગ્રેશન અને નો-ડ્યુઝ પત્ર' : 'TRANSFER / MIGRATION & NO-DUES LETTER', logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:8px 12px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">' +
          '<span><strong>GR No.:</strong> ' + esc(stu.gr_no) + (stu.lc_no ? (' &bull; <strong>LC:</strong> ' + esc(stu.lc_no)) : '') + '</span>' +
          '<span><strong>' + (isGu ? 'તારીખ: ' : 'Date: ') + '</strong>' + esc(today) + '</span>' +
        '</div>' +
        '<div style="border:1.2px solid #CBD5E1;border-radius:10px;padding:18px 20px;font-size:13.5px;line-height:1.95;white-space:pre-wrap;color:#0F172A;background:#FFFFFF;">' +
          esc(bodyTxt) +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:26px;font-size:12px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:160px;text-align:center;border-top:1px dashed #64748B;padding-top:6px;">' + (isGu ? 'શાળાનો સિક્કો' : 'School Seal') + '</div>' +
        '<div style="width:220px;text-align:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:42px;max-width:160px;object-fit:contain;margin-bottom:4px;" />' : '<div style="height:36px;"></div>') +
          '<div style="border-top:1px solid #1E3A5F;padding-top:6px;">' + esc(pDesig) + '</div>' +
          '<div style="font-size:10px;font-weight:500;color:#475569;margin-top:2px;">' + esc(sName) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  global.SS_PDF_GR = {
    buildAdmissionFormPage,
    buildSingleIdCardPage,
    buildEightUpIdCardPages,
    buildBonafidePage,
    buildBilingualLcPage,
    buildVaypatrakPages,
    buildInwardOutwardPage,
    buildTarijPages,
    buildCharacterCertPage,
    buildStudyCertPage,
    buildDobCasteExtractPage,
    buildTransferLetterPage
  };
})(window);
