import { isFalowenIOS } from "../lib/featureFlags";
import BookShare from "./BookShare";
import React, {useEffect, useRef, useState} from "react";
import {getBackendUrl} from "../services/backendUrl";
import {BOOK_PAGES, indicativeUsd} from "./BooksCatalog";
import "./BookStoreCheckout.css";
import "./BookProductPage.css";

const API = getBackendUrl();
const money = amount => `GH₵${Number(amount).toFixed(2)}`;
const productForSlug = slug => Object.entries(BOOK_PAGES).find(([,page]) => page.href === `/books/${slug}`);
async function request(path, options = {}) {
  const response = await fetch(API + path, options);
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw Error(data.error || "Unable to load the bookstore. Please try again.");
  return data;
}
// Short, source-checked excerpts from the 328-page clean A2 PDF (pages 2, 7, 14).
// Do not publish or fetch the private full PDF from the public storefront.
function A2BookPreviewSample({page}) {
  return <article className="fb-slide-paper fb-a2-preview" aria-label={`A2 book sample from page ${page}`}>
    <div className="fb-a2-preview-top"><strong>FALOWEN</strong><span>A2 COURSE BOOK · SAMPLE</span></div>
    {page === 2 ? <>
      <h2>Contents</h2>
      <p className="fb-a2-preview-lead">Grammar Notes &amp; Workbook · 28 learning days</p>
      <dl className="fb-a2-preview-contents">
        <div><dt>Day 1 · Small Talk 1.1</dt><dd>5</dd></div>
        <div><dt>Grammar</dt><dd>5</dd></div>
        <div><dt>Workbook</dt><dd>10</dd></div>
        <div><dt>Day 2 · Personen beschreiben 1.2</dt><dd>18</dd></div>
        <div><dt>Day 3 · Dinge und Personen vergleichen 1.3</dt><dd>31</dd></div>
        <div><dt>Day 4 · Wo möchten wir uns treffen? 2.4</dt><dd>45</dd></div>
      </dl>
    </> : page === 7 ? <>
      <p className="fb-a2-preview-lead">A2 · Day 1 · Grammar Notes</p>
      <h2>weil: the verb goes to the end</h2>
      <p><strong>weil</strong> introduces a subordinate clause (<em>Nebensatz</em>).
        The conjugated verb moves to the end of the clause.</p>
      <div className="fb-a2-preview-example">
        <p>Ich lerne Deutsch, weil ich in Deutschland arbeiten möchte.</p>
        <p>Ich bleibe heute zu Hause, weil ich krank bin.</p>
        <p>Ich bin entspannt, weil ich heute frei habe.</p>
      </div>
      <p>With a modal verb, the modal verb comes at the end.</p>
    </> : <>
      <p className="fb-a2-preview-lead">A2 · Day 1 · Teil 3 · Lesen</p>
      <h2>Neu im Büro</h2>
      <p>Lies zuerst die Fragen. Suche dann im Text nach Namen, Uhrzeiten, Orten und Gründen.</p>
      <div className="fb-a2-preview-example">
        <strong>Lesetext</strong>
        <p>Hallo Ben,</p>
        <p>ich bin seit Montag neu bei der Firma Keller. Meine Kollegin Jana sitzt neben mir und hilft mir oft.</p>
        <p>In der Mittagspause essen wir meistens in der Kantine.</p>
      </div>
      <p className="fb-a2-preview-lead">Weitere Aufgaben findest du im vollständigen Kursbuch.</p>
    </>}
    <div className="fb-a2-preview-footer"><span>Selected excerpt · not a full PDF page</span><span>{page} / 328</span></div>
  </article>;
}


function B1BookPreviewSample({page}) {
  return <article className="fb-slide-paper fb-a2-preview" aria-label={`B1 book sample from page ${page}`}>
    <div className="fb-a2-preview-top"><strong>FALOWEN</strong><span>B1 COURSE BOOK · SAMPLE</span></div>
    {page === 2 ? <>
      <h2>Contents</h2>
      <p className="fb-a2-preview-lead">Course &amp; Workbook · 28 learning days</p>
      <dl className="fb-a2-preview-contents">
        <div><dt>Day 1 · Traumwelten</dt><dd>5</dd></div>
        <div><dt>Day 2 · Freunde fürs Leben</dt><dd>22</dd></div>
        <div><dt>Day 3 · Erfolgsgeschichten</dt><dd>36</dd></div>
        <div><dt>Day 4 · Wohnung suchen</dt><dd>52</dd></div>
      </dl>
    </> : page === 7 ? <>
      <p className="fb-a2-preview-lead">B1 · Day 1 · Grammar Notes</p>
      <h2>Präsens &amp; Perfekt</h2>
      <p>Use Präsens for what is happening now, habits and scheduled future plans. Form Perfekt with haben/sein and Partizip II at the end.</p>
      <div className="fb-a2-preview-example">
        <p>Ich lerne Deutsch.</p><p>Ich habe Deutsch gelernt.</p>
      </div>
    </> : <>
      <p className="fb-a2-preview-lead">B1 · Day 1 · Teil 3 · Lesen</p>
      <h2>Traumdeutung und ihre Bedeutung</h2>
      <p>Träume faszinieren die Menschheit seit Jahrtausenden. In vielen Kulturen werden Träume als Botschaften aus einer anderen Welt betrachtet.</p>
      <p className="fb-a2-preview-lead">Read the full passage and complete the B1 comprehension questions in the book.</p>
    </>}
    <div className="fb-a2-preview-footer"><span>Selected excerpt · not a full PDF page</span><span>{page} / 420</span></div>
  </article>;
}

function FalowenA1ExamPreviewSample({ page }) {
  return <article className="fb-slide-paper fb-a2-preview" aria-label={`German A1 exam workbook preview page ${page}`}>
    <div className="fb-a2-preview-top"><strong>FALOWEN</strong><span>GERMAN A1 · SAMPLE</span></div>
    {page === 2 ? <>
      <h2>How to use this workbook</h2>
      <p className="fb-a2-preview-lead">Learn the pattern → Try it → Check → Try again.</p>
      <p>A 30-day study plan helps you practise all four exam skills.</p>
      <div className="fb-a2-preview-example"><strong>Listening</strong><p>QR links open existing Falowen Hören exercises. A Falowen account with listening access is required; the PDF purchase does not include audio access.</p></div>
    </> : page === 14 ? <>
      <h2>Schreiben · The Falowen Method</h2>
      <p className="fb-a2-preview-lead">Formal or informal? Choose the right opening.</p>
      <div className="fb-a2-preview-example">
        <strong>Formal</strong><p>Ich schreibe Ihnen, weil ich Informationen brauche.</p>
        <strong>Informal</strong><p>Ich schreibe dir, weil ich dich einladen möchte.</p>
      </div>
      <p>Check the comma before <strong>weil</strong> and the conjugated verb at the end.</p>
    </> : <>
      <h2>Two guided practice tests</h2>
      <p className="fb-a2-preview-lead">A1 · Lesen, Hören, Schreiben &amp; Sprechen</p>
      <p>Read the task, answer independently, then check your responses in the answer key.</p>
      <div className="fb-a2-preview-example"><strong>Sprechen · Teil 3</strong>
        <p>Können Sie mir bitte einen Stift geben?</p><p>Ja, natürlich. Bitte schön!</p></div>
    </>}
    <div className="fb-a2-preview-footer"><span>Illustrative public sample · full workbook delivered privately</span><span>{page} / 50</span></div>
  </article>;
}

function PreviewSlides({productId, title, cover}) {
  const track = useRef(null);
  const [current, setCurrent] = useState(0);
  const pages = productId === "german-a1-exam-preparation" ? [2,14,22]
    : productId === "a2-course-workbook" ? [2,7,14] // Selected, verified excerpts; the complete PDF remains private.
    : productId === "b1-course-workbook" ? [2,7,16]
    : productId === "a1-course-workbook" ? [1,2,3]
    : productId === "a1-writing-model-exams" ? [5,11,21]
    : productId === "writing-skills-a1-c2" ? [5,7,9] : [5,21,31];
  const move = index => track.current?.scrollTo({left:index * track.current.clientWidth, behavior:"smooth"});
  return <section className="fb-slides" aria-label="Book preview slideshow">
    <div className="fb-slides-track" ref={track} onScroll={event => {
      const el=event.currentTarget;
      if(el.clientWidth) setCurrent(Math.round(el.scrollLeft/el.clientWidth));
    }}>
      <div className="fb-slide"><img src={cover} alt={`${title} cover`} width="300" height="425" /></div>
      {pages.map(page=><div className="fb-slide" key={page}>
        {productId === "german-a1-exam-preparation" ? <FalowenA1ExamPreviewSample page={page} />
          : productId === "a2-course-workbook" ? <A2BookPreviewSample page={page} />
          : productId === "b1-course-workbook" ? <B1BookPreviewSample page={page} />
          : <a href={`/books/previews/${productId}-${page}.webp`} target="_blank" rel="noopener noreferrer" aria-label={`Enlarge preview page ${page}`}>
              <img src={`/books/previews/${productId}-${page}.webp`} alt={`${title} · Preview page ${page}`} loading="lazy" width="950" height="1344" />
            </a>}
      </div>)}
    </div>
    <div className="fb-slides-controls">
      <button type="button" aria-label="Previous preview" disabled={current===0} onClick={()=>move(current-1)}>←</button>
      <span aria-live="polite">{current+1} / {pages.length+1}</span>
      <button type="button" aria-label="Next preview" disabled={current===pages.length} onClick={()=>move(current+1)}>→</button>
    </div>
    <p className="fb-muted">{productId === "a2-course-workbook"
      ? "Preview selected contents, grammar and reading excerpts · The full 328-page PDF is delivered privately after verified payment."
      : productId === "b1-course-workbook"
      ? "Preview selected contents, grammar and reading excerpts · The full 420-page PDF is delivered privately after verified payment."
      : "Swipe to preview · Tap a page to enlarge."}</p>
  </section>;
}
export default function BookProductPage({slug, checkout=false, basePath="/books"}) {
  const bookHref = href => basePath + href.slice("/books".length);
  const product = productForSlug(slug);
  const productId = product?.[0], page = product?.[1];
  const [catalog,setCatalog]=useState(null), [fx,setFx]=useState(null);
  const [edition,setEdition]=useState(()=>new URLSearchParams(window.location.search).get("edition") || "");
  const [customer,setCustomer]=useState({name:"",email:"",phone:""});
  const [quantity,setQuantity]=useState(1), [delivery,setDelivery]=useState("collection"), [address,setAddress]=useState("");
  const [error,setError]=useState(""), [busy,setBusy]=useState(false);
  useEffect(()=>{
    let active=true;
    request("/books/catalog").then(data=>{if(active) setCatalog(data);}).catch(e=>{if(active) setError(e.message);});
    request("/fx/usd-ghs").then(data=>{if(active) setFx(data);}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const listing=catalog?.catalogTitles?.find(item=>item.id===productId);
  const offers=(listing?.bookIds || []).map(id=>catalog?.books?.find(book=>book.id===id)).filter(Boolean);
  const selected=offers.find(book=>book.id===edition) || offers[0];
  const available=listing?.status==="available" && Boolean(selected);
  const canPay=!isFalowenIOS() && available && catalog?.paymentsEnabled===true;
  useEffect(()=>{
    const meta=document.querySelector('meta[name="description"]'), previousDescription=meta?.getAttribute("content");
    if(meta && listing?.description) meta.setAttribute("content",listing.description);
    const previous=document.title;
    document.title=(checkout ? "Checkout · " : "")+(listing?.title || "Falowen Books")+" | Falowen";
    const existing=document.head.querySelector('link[rel="canonical"]');
    const canonical=existing || document.createElement("link"), old=existing?.getAttribute("href");
    canonical.rel="canonical"; canonical.href="https://www.falowen.app/books/"+slug;
    if(!existing) document.head.appendChild(canonical);
    return ()=>{document.title=previous; if(meta && previousDescription!==null) meta.setAttribute("content",previousDescription); if(!existing) canonical.remove(); else if(old===null) canonical.removeAttribute("href"); else canonical.setAttribute("href",old);};
  },[listing?.title,listing?.description,slug,checkout]);
  async function pay(event) {
    event.preventDefault();
    if(!canPay || busy) return;
    setBusy(true); setError("");
    try {
      const data=await request("/books/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        bookId:selected.id,...customer, quantity:selected.format==="digital"?1:Number(quantity),
        ...(selected.format==="printed"?{deliveryMethod:delivery,deliveryAddress:delivery==="delivery"?address:""}:{}),
      })});
      const url=new URL(data.authorization_url);
      if(url.protocol!=="https:" || !["checkout.paystack.com","paystack.com"].includes(url.hostname)) throw Error("Unexpected payment destination.");
      window.location.assign(url.toString());
    } catch(e) {setError(e.message);setBusy(false);}
  }
  if(!product) return <main className="fb-page"><div className="fb-shell"><h1>Book not found</h1><a href={basePath}>Browse books</a></div></main>;
  const total=selected ? selected.priceGhs*(selected.format==="printed"?Number(quantity):1) : 0;
  return <main className="fb-page"><div className="fb-shell fb-product-shell">
    <nav className="fb-breadcrumb" aria-label="Breadcrumb"><a href={basePath === "/books" ? "/" : "/campus/course"}>Falowen</a><span>/</span><a href={basePath}>Books</a>{checkout && <><span>/</span><a href={bookHref(page.href)}>Book details</a></>}</nav>
    {error && <p className="fb-error" role="alert">{error}</p>}
    {!listing ? <p role="status">{error ? "Book information is unavailable. Please reload to try again." : "Loading book…"}</p> : <>
      <section className="fb-product-layout">
        {!checkout && <PreviewSlides productId={productId} title={listing.title} cover={page.cover} />}
        <div className="fb-product-info">
          <p className="fb-eyebrow">LEARN LANGUAGE EDUCATION ACADEMY · FALOWEN</p>
          <h1>{checkout ? "Checkout" : listing.title}</h1>
          {checkout ? <><h2>{listing.title}</h2><a href={bookHref(page.href)}>← Back to book details</a></> : <>
            <p className="fb-lede">{listing.description}</p><p>{listing.pages} pages · {listing.levelTags?.join(" / ")}</p>
          </>}
          {available ? <>
            <fieldset className="fb-product-editions"><legend>Choose your format</legend>
              {offers.map(book=><label key={book.id} className="fb-edition">
                <input type="radio" name="edition" checked={book.id===selected.id} onChange={()=>{setEdition(book.id);setQuantity(1);}} />
                <span>{book.format==="digital"?"Digital PDF":["a2-course-workbook","b1-course-workbook"].includes(productId)?"Printed on demand":"Printed book"}</span>
                <strong>{money(book.priceGhs)}<small>{indicativeUsd(book.priceGhs,fx)}</small></strong>
              </label>)}
            </fieldset>
            {selected.format === "digital" && selected.deliveryMode === "manual_email" &&
              <p className="fb-muted" role="note">Manual PDF delivery: after payment is verified, Falowen sends this PDF to the email you provide at checkout. This is not an instant download.</p>}
            {!checkout && (canPay ? <a className="fb-btn fb-btn-primary fb-pay" href={`${bookHref(page.href)}/checkout?edition=${encodeURIComponent(selected.id)}`}>Buy Now</a>
              : <button className="fb-btn fb-btn-primary" disabled>{isFalowenIOS() ? "Preview only" : "Checkout temporarily unavailable"}</button>)}
          </> : <p role="status">Coming Soon · Unavailable for purchase</p>}
          {checkout && available && <form className="fb-form" onSubmit={pay}>
            <h2>Your contact details</h2>
            {[["name","Full name","text"],["email","Email address","email"],["phone","Phone / WhatsApp","tel"]].map(([id,label,type])=><label key={id}>{label}
              <input required type={type} minLength={id==="name"?3:undefined} maxLength={id==="name"?120:id==="email"?254:25}
                autoComplete={id==="phone"?"tel":id} value={customer[id]} onChange={e=>setCustomer({...customer,[id]:e.target.value})} />
            </label>)}
            <label>Quantity<input type="number" min="1" max="20" step="1" required value={selected.format==="digital"?1:quantity}
              disabled={selected.format==="digital"} onChange={e=>setQuantity(e.target.value)} /></label>
            {selected.format==="digital" ? <p>{selected.deliveryMode === "secure_download"
                ? "One PDF per purchase. After payment verification, use the secure download on your confirmation page."
                : "One PDF per purchase. This edition is sent manually to your email after payment verification; it is not an instant download. If it has not arrived, contact learngermanghana@gmail.com with your Paystack reference."}</p> : <>
              <label>Collection or delivery<select value={delivery} onChange={e=>setDelivery(e.target.value)}><option value="collection">Collection</option><option value="delivery">Delivery</option></select></label>
              {delivery==="delivery" && <label>Delivery address<textarea required maxLength={500} autoComplete="street-address" value={address} onChange={e=>setAddress(e.target.value)} /></label>}
              <p>Printed on demand. Delivery is arranged and charged separately by Falowen.</p>
            </>}
            <div className="fb-total"><span>Book total</span><strong>{money(total)}<small>{indicativeUsd(total,fx)}</small></strong></div>
            <p>Paystack charges in GHS. USD is an estimate only.</p>
            <button type="submit" className="fb-btn fb-btn-primary fb-pay" disabled={!canPay||busy}>{busy?"Opening Paystack…":canPay?`Continue to Paystack · ${money(total)}`:"Checkout temporarily unavailable"}</button>
          </form>}
          {!checkout && <section className="fb-related" aria-label="Related books"><h2>Explore other books</h2>
            <div>{catalog.catalogTitles.filter(item=>item.id!==productId && BOOK_PAGES[item.id]).map(item=><a key={item.id} href={bookHref(BOOK_PAGES[item.id].href)}>
              <img src={BOOK_PAGES[item.id].cover} alt="" width="70" height="100" /><span>{item.title}{item.status!=="available" && <small>Coming Soon</small>}</span>
            </a>)}</div>
          </section>}
          {!checkout && <BookShare key={slug} page={page} title={listing.title} description={listing.description} inlineActions />}
        </div>
      </section>
    </>}
  </div></main>;
}
