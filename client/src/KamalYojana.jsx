import React, { useMemo, useState } from "react";
import { ExternalLink, FileText, IndianRupee, QrCode, ShieldCheck, Download, CheckCircle2 } from "lucide-react";
import "./KamalYojana.css";

const API = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const OFFICIAL_PORTAL = "https://cmkamal.up.gov.in/";

const initialForm = {
  applicantName: "", phone: "", age: "", district: "Lakhimpur Kheri", tehsil: "", village: "",
  voterStatus: "registered", familyApplicant: "no", incomeTax: "no", governmentServiceFamily: "no",
  applicantContractualGovt: "no", electedRepresentative: "no", aadhaarSeededBank: "unknown",
  businessPlan: "", trainingInterest: "yes", consent: false
};

function KamalYojanaPage({ adminToken = "", isAdmin = false, onMessage = () => {} }) {
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [exportBusy, setExportBusy] = useState(false);
  const pageUrl = useMemo(() => typeof window !== "undefined" ? window.location.origin + "/#kamal-yojana" : "", []);
  const qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=" + encodeURIComponent(pageUrl);

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));

  async function submitApplication(event) {
    event.preventDefault();
    setBusy(true); setStatus(""); setApplicationId("");
    try {
      const response = await fetch(API + "/kamal/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "फॉर्म जमा नहीं हो पाया। कृपया दोबारा प्रयास करें।");
      setApplicationId(data.reference || "");
      setStatus("आपकी प्रारम्भिक जानकारी DDCS में सुरक्षित दर्ज हो गई है। यह सरकारी आवेदन या पात्रता स्वीकृति नहीं है।");
      setForm(initialForm);
      onMessage("कमल योजना की प्रारम्भिक जानकारी दर्ज हो गई है।");
    } catch (error) {
      setStatus(error.message || "नेटवर्क समस्या के कारण जानकारी जमा नहीं हुई।");
    } finally { setBusy(false); }
  }

  async function exportApplications() {
    setExportBusy(true);
    try {
      const response = await fetch(API + "/admin/kamal-applications.csv", { headers: { Authorization: "Bearer " + adminToken } });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Excel export उपलब्ध नहीं है।");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "ddcs-cm-kamal-applications.csv";
      document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      onMessage("CSV फाइल डाउनलोड हो गई। इसे Microsoft Excel या Google Sheets में खोलें।");
    } catch (error) { onMessage(error.message || "Export नहीं हो पाया।"); }
    finally { setExportBusy(false); }
  }

  return <section className="kamalPage" id="kamal-yojana">
    <div className="kamalHero">
      <div className="kamalHeroCopy">
        <span className="kamalEyebrow">उत्तर प्रदेश सरकार · महिला उद्यमिता सहायता</span>
        <h2>मुख्यमंत्री कमल योजना</h2>
        <h3>मुख्यमंत्री कर्मशील आत्मनिर्भर महिला लाभ योजना (CM KAMAL YOJANA)</h3>
        <p>पात्र महिलाओं को स्वरोजगार, सूक्ष्म उद्यम, प्रशिक्षण और चरणबद्ध वित्तीय सहायता से जोड़ने की सरकारी योजना।</p>
        <div className="kamalHeroActions">
          <a className="kamalPrimary" href={OFFICIAL_PORTAL} target="_blank" rel="noreferrer">सरकारी पोर्टल पर आवेदन करें <ExternalLink size={17}/></a>
          <a className="kamalSecondary" href="#kamal-registration">DDCS सहायता फॉर्म भरें ↓</a>
        </div>
        <small>DDCS एक स्वतंत्र डिजिटल सेवा केंद्र है, सरकारी विभाग नहीं।</small>
      </div>
      <div className="kamalHeroMark"><span>कमल</span><b>₹20,000</b><small>कुल प्रस्तावित अनुदान<br/>पात्रता एवं स्वीकृति के अधीन</small></div>
    </div>

    <div className="kamalNotice"><ShieldCheck size={20}/><p><b>महत्वपूर्ण:</b> यह पेज केवल जानकारी और DDCS से संपर्क/सहायता के लिए है। वास्तविक आवेदन केवल आधिकारिक सरकारी पोर्टल पर करें। DDCS फॉर्म भरने से सरकारी आवेदन जमा नहीं होता और लाभ की गारंटी नहीं मिलती।</p></div>

    <div className="kamalSectionHead"><span>01 · योजना का परिचय</span><h2>कमल योजना क्या है?</h2><p>वित्तीय वर्ष 2026–27 से शुरू की गई इस योजना का उद्देश्य उत्तर प्रदेश की पात्र महिलाओं को आर्थिक रूप से आत्मनिर्भर बनाना, स्वरोजगार/सूक्ष्म उद्यम शुरू करने में मदद करना और व्यवसाय के लिए प्रशिक्षण तथा बैंकिंग सहायता से जोड़ना है। योजना का नोडल विभाग उत्तर प्रदेश का महिला कल्याण विभाग है।</p></div>

    <div className="kamalBenefitGrid">
      <article><IndianRupee/><b>₹10,000</b><h3>पहली किस्त</h3><p>डिजिटल सत्यापन, स्व-घोषणा और जिला स्तरीय समिति की स्वीकृति के बाद DBT के माध्यम से।</p></article>
      <article><IndianRupee/><b>₹10,000</b><h3>दूसरी किस्त</h3><p>व्यवसाय/आर्थिक गतिविधि चुनने और निर्धारित प्रशिक्षण की पुष्टि के बाद, स्वीकृति के अधीन।</p></article>
      <article><IndianRupee/><b>₹5 लाख तक</b><h3>पहला ऋण चरण</h3><p>इच्छुक पात्र लाभार्थी व्यवसाय शुरू करने के लिए निर्धारित शर्तों पर ब्याजमुक्त और गारंटीमुक्त ऋण हेतु आवेदन कर सकती हैं।</p></article>
      <article><IndianRupee/><b>₹10 लाख तक</b><h3>दूसरा ऋण चरण</h3><p>पहले चरण का ऋण चुकाने के बाद व्यवसाय विस्तार हेतु, बैंक/वित्तीय संस्था की स्वीकृति और नियमों के अनुसार।</p></article>
    </div>

    <div className="kamalTwoCol">
      <article className="kamalInfoCard">
        <h3>पात्रता की मुख्य शर्तें</h3>
        <ul>
          <li>आवेदिका उत्तर प्रदेश की निवासी हो और उसका नाम उत्तर प्रदेश की मतदाता सूची में दर्ज हो।</li>
          <li>01 जनवरी 2027 को आयु 18 से 60 वर्ष के बीच हो (18 और 60 शामिल)।</li>
          <li>एक परिवार से केवल एक महिला आवेदन/लाभ प्राप्त कर सकती है।</li>
          <li>आवेदिका के नाम आधार-सीडेड और DBT के लिए सक्रिय बैंक खाता होना चाहिए।</li>
          <li>यदि मतदाता सूची में नाम अभी दर्ज नहीं है, तो Form-6 जमा करने के बाद मिले रेफरेंस नंबर से प्रक्रिया शुरू हो सकती है; EPIC जारी होने पर उसे पोर्टल पर अपडेट करना आवश्यक है।</li>
        </ul>
      </article>
      <article className="kamalInfoCard kamalExclusion">
        <h3>कौन अपात्र हो सकता है?</h3>
        <ul>
          <li>आवेदिका या उसके पति आयकरदाता हों।</li>
          <li>आवेदिका के परिवार का कोई सदस्य केंद्र/राज्य सरकार, सरकारी उपक्रम या स्थानीय निकाय की सरकारी सेवा में हो।</li>
          <li>आवेदिका स्वयं सरकारी विभाग में संविदा, आउटसोर्सिंग या मानदेय पर कार्यरत हो।</li>
          <li>आवेदिका या उसका पति निर्वाचित जनप्रतिनिधि हो (ग्राम पंचायत सदस्य के अपवाद सहित)।</li>
          <li>एक ही परिवार से एक से अधिक महिला द्वारा लाभ लेने का प्रयास किया जाए।</li>
        </ul>
        <small>अंतिम पात्रता सरकारी पोर्टल पर डिजिटल जाँच और जिला स्तरीय समिति तय करेगी।</small>
      </article>
    </div>

    <div className="kamalTwoCol">
      <article className="kamalInfoCard">
        <h3>आवेदन के समय क्या तैयार रखें?</h3>
        <ul>
          <li>आधार कार्ड और OTP प्राप्त करने के लिए अपना मोबाइल फोन।</li>
          <li>मतदाता पहचान पत्र (EPIC) या Form-6 जमा करने के बाद मिला रेफरेंस नंबर।</li>
          <li>आवेदिका के नाम का आधार-सीडेड सक्रिय बैंक खाता।</li>
          <li>व्यवसाय/स्वरोजगार की रुचि और प्रशिक्षण से जुड़ी जानकारी।</li>
        </ul>
        <p className="kamalPrivacyNote">DDCS के इस प्रारम्भिक फॉर्म में आधार नंबर, EPIC नंबर, OTP, बैंक खाता नंबर या दस्तावेज़ अपलोड न करें।</p>
      </article>
      <article className="kamalInfoCard">
        <h3>आवेदन कैसे करें?</h3>
        <ol>
          <li>आधिकारिक पोर्टल <a href={OFFICIAL_PORTAL} target="_blank" rel="noreferrer">cmkamal.up.gov.in</a> खोलें।</li>
          <li>स्वयं आवेदन या किसी की सहायता से आवेदन का विकल्प चुनें।</li>
          <li>आधार प्रमाणीकरण/OTP और मतदाता विवरण के साथ सरकारी फॉर्म भरें।</li>
          <li>पात्रता संबंधी स्व-घोषणा पूरी कर आवेदन सबमिट करें।</li>
          <li>पंजीकरण संख्या सुरक्षित रखें और पोर्टल/SMS पर स्थिति देखें।</li>
        </ol>
        <small>सरकारी आवेदन प्रक्रिया निःशुल्क है। किसी अनधिकृत वेबसाइट या व्यक्ति को OTP न दें।</small>
      </article>
    </div>

    <div className="kamalTimeline">
      <h3>लाभ मिलने की प्रक्रिया</h3>
      <div><b>1</b><span><strong>प्रारम्भिक आवेदन</strong><small>आधिकारिक पोर्टल पर फॉर्म और स्व-घोषणा।</small></span></div>
      <div><b>2</b><span><strong>डिजिटल सत्यापन एवं जिला स्वीकृति</strong><small>आयु, मतदाता स्थिति, परिवार और अन्य पात्रता शर्तों की जाँच।</small></span></div>
      <div><b>3</b><span><strong>पहली किस्त ₹10,000</strong><small>स्वीकृति के बाद आधार-सीडेड बैंक खाते में DBT।</small></span></div>
      <div><b>4</b><span><strong>व्यवसाय चयन और प्रशिक्षण</strong><small>रुचि, कौशल और स्थानीय मांग के अनुसार गतिविधि का चयन व प्रशिक्षण।</small></span></div>
      <div><b>5</b><span><strong>दूसरी किस्त ₹10,000</strong><small>प्रशिक्षण/पुष्टि और समिति की स्वीकृति के बाद।</small></span></div>
      <div><b>6</b><span><strong>वैकल्पिक ऋण सुविधा</strong><small>इच्छुक लाभार्थी निर्धारित शर्तों पर बैंक में ऋण हेतु आवेदन कर सकती हैं; ऋण अनिवार्य नहीं है।</small></span></div>
    </div>

    <div className="kamalRegistration" id="kamal-registration">
      <div className="kamalFormIntro">
        <span>DDCS सहायता एवं संपर्क पंजीकरण</span><h2>प्रारम्भिक जानकारी फॉर्म</h2>
        <p>इस फॉर्म से DDCS टीम आपसे संपर्क करके सामान्य जानकारी, दस्तावेज़ चेकलिस्ट और आधिकारिक आवेदन प्रक्रिया समझाने में मदद कर सकती है। यह सरकारी आवेदन नहीं है।</p>
        <div className="kamalQr"><img src={qrUrl} alt="कमल योजना जानकारी और DDCS सहायता फॉर्म का QR कोड"/><span><QrCode size={17}/> QR स्कैन करके यह पेज खोलें</span></div>
        <div className="kamalContact"><b>Deepak Digital Computer Studio</b><a href="tel:9794210366">9794210366</a> · <a href="https://wa.me/919794210366" target="_blank" rel="noreferrer">WhatsApp सहायता</a></div>
      </div>
      <form className="kamalForm" onSubmit={submitApplication}>
        <div className="kamalFormHeading"><FileText/><div><h3>उम्मीदवार की जानकारी</h3><p>सभी * वाले फ़ील्ड भरें।</p></div></div>
        <label>आवेदिका का पूरा नाम *<input required minLength="2" maxLength="100" value={form.applicantName} onChange={e=>update("applicantName",e.target.value)} placeholder="नाम जैसा आधिकारिक दस्तावेज़ में है"/></label>
        <div className="kamalFieldRow">
          <label>मोबाइल नंबर *<input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength="10" value={form.phone} onChange={e=>update("phone",e.target.value.replace(/\D/g,"").slice(0,10))} placeholder="10 अंकों का मोबाइल"/></label>
          <label>01-01-2027 को आयु *<input required type="number" min="18" max="60" value={form.age} onChange={e=>update("age",e.target.value)} placeholder="18 से 60 वर्ष"/></label>
        </div>
        <div className="kamalFieldRow">
          <label>जनपद *<input required maxLength="80" value={form.district} onChange={e=>update("district",e.target.value)} /></label>
          <label>तहसील / ब्लॉक *<input required maxLength="80" value={form.tehsil} onChange={e=>update("tehsil",e.target.value)} placeholder="तहसील या ब्लॉक"/></label>
        </div>
        <label>ग्राम / वार्ड *<input required maxLength="100" value={form.village} onChange={e=>update("village",e.target.value)} placeholder="ग्राम या वार्ड का नाम"/></label>
        <label>मतदाता सूची में स्थिति *
          <select required value={form.voterStatus} onChange={e=>update("voterStatus",e.target.value)}>
            <option value="registered">मेरा नाम UP मतदाता सूची में दर्ज है</option><option value="form6">Form-6 जमा किया है / रेफरेंस नंबर मिला है</option><option value="not_registered">अभी नाम दर्ज नहीं है और Form-6 नहीं भरा</option>
          </select>
        </label>
        <div className="kamalFieldRow">
          <label>क्या परिवार की किसी अन्य महिला ने इस योजना के लिए आवेदन किया है? *
            <select value={form.familyApplicant} onChange={e=>update("familyApplicant",e.target.value)}><option value="no">नहीं</option><option value="yes">हाँ</option><option value="unsure">पता नहीं</option></select>
          </label>
          <label>क्या आप या आपके पति आयकरदाता हैं? *
            <select value={form.incomeTax} onChange={e=>update("incomeTax",e.target.value)}><option value="no">नहीं</option><option value="yes">हाँ</option><option value="unsure">पता नहीं</option></select>
          </label>
        </div>
        <div className="kamalFieldRow">
          <label>क्या परिवार का कोई सदस्य सरकारी सेवा में है? *
            <select value={form.governmentServiceFamily} onChange={e=>update("governmentServiceFamily",e.target.value)}><option value="no">नहीं</option><option value="yes">हाँ</option><option value="unsure">पता नहीं</option></select>
          </label>
          <label>क्या आप स्वयं सरकारी विभाग में संविदा/आउटसोर्स/मानदेय पर कार्यरत हैं? *
            <select value={form.applicantContractualGovt} onChange={e=>update("applicantContractualGovt",e.target.value)}><option value="no">नहीं</option><option value="yes">हाँ</option><option value="unsure">पता नहीं</option></select>
          </label>
        </div>
        <label>क्या आप या आपके पति निर्वाचित जनप्रतिनिधि हैं? (ग्राम पंचायत सदस्य को छोड़कर) *
          <select value={form.electedRepresentative} onChange={e=>update("electedRepresentative",e.target.value)}><option value="no">नहीं</option><option value="yes">हाँ</option><option value="unsure">पता नहीं</option></select>
        </label>
        <label>क्या आपके नाम का बैंक खाता आधार-सीडेड और DBT के लिए सक्रिय है? *
          <select value={form.aadhaarSeededBank} onChange={e=>update("aadhaarSeededBank",e.target.value)}><option value="yes">हाँ</option><option value="no">नहीं</option><option value="unknown">पता नहीं</option></select>
        </label>
        <label>आप कौन-सा व्यवसाय / स्वरोजगार शुरू करना चाहती हैं? *<textarea required minLength="3" maxLength="800" value={form.businessPlan} onChange={e=>update("businessPlan",e.target.value)} placeholder="जैसे सिलाई, किराना, ब्यूटी पार्लर, डेयरी, खाद्य प्रसंस्करण, डिजिटल सेवा आदि"/></label>
        <label>क्या आप व्यवसाय से संबंधित प्रशिक्षण लेना चाहेंगी? *
          <select value={form.trainingInterest} onChange={e=>update("trainingInterest",e.target.value)}><option value="yes">हाँ</option><option value="no">नहीं / पहले से प्रशिक्षण है</option><option value="discuss">पहले जानकारी चाहती हूँ</option></select>
        </label>
        <label className="kamalConsent"><input type="checkbox" required checked={form.consent} onChange={e=>update("consent",e.target.checked)}/><span>मैं सहमति देती हूँ कि DDCS मेरी दी गई संपर्क एवं प्रारम्भिक पात्रता जानकारी का उपयोग केवल इस योजना के संबंध में मुझसे संपर्क करने के लिए करे। मुझे पता है कि यह सरकारी आवेदन नहीं है। *</span></label>
        <button className="kamalSubmit" type="submit" disabled={busy}>{busy ? "जानकारी जमा हो रही है…" : "DDCS को जानकारी भेजें →"}</button>
        {status && <div className="kamalSubmitStatus" role="status"><CheckCircle2/>{status}{applicationId && <b> संदर्भ: {applicationId}</b>}</div>}
        <p className="kamalPrivacyNote">कृपया यहाँ Aadhaar/EPIC नंबर, OTP, बैंक खाता नंबर, पासवर्ड या दस्तावेज़ अपलोड न करें। जानकारी केवल DDCS सहायता के लिए है; अंतिम सत्यापन सरकार करेगी।</p>
      </form>
    </div>

    {isAdmin && <div className="kamalAdminExport"><span>DDCS Admin · उम्मीदवारों की सूची</span><button type="button" onClick={exportApplications} disabled={exportBusy}><Download size={17}/>{exportBusy ? "डाउनलोड हो रहा है…" : "Excel / Google Sheets के लिए CSV डाउनलोड करें"}</button></div>}

    <div className="kamalSources">
      <b>सरकारी जानकारी एवं सावधानी</b>
      <p>लाभ, पात्रता और प्रक्रिया सरकारी शासनादेश तथा पोर्टल के अनुसार बदल सकती है। आवेदन से पहले आधिकारिक वेबसाइट पर नवीनतम निर्देश अवश्य पढ़ें।</p>
      <a href={OFFICIAL_PORTAL} target="_blank" rel="noreferrer">आधिकारिक CM KAMAL पोर्टल <ExternalLink size={14}/></a>
      <a href="https://www.up.gov.in/" target="_blank" rel="noreferrer">उत्तर प्रदेश सरकार <ExternalLink size={14}/></a>
    </div>
  </section>;
}

export default KamalYojanaPage;
