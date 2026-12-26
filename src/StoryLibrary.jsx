import React,{useRef,useState} from 'react';
import {BookOpen,ChevronLeft,ChevronRight,MoonStar,Pause,Play,RotateCcw,Square,Star,Type,Volume2} from 'lucide-react';
import {readingMinutes,storybooks,storyPages} from './storybooks.js';
import {bibleStorybooks} from './bibleStorybooks.js';
import SleepStudioNav from './SleepStudioNav.jsx';
import StoryIllustration from './StoryIllustration.jsx';
import useStoryNarration from './useStoryNarration.js';
import useStorySwipe from './useStorySwipe.js';
import storyNarration from './storyNarration.json';
import {loadStoryPrefs,saveReadingPosition,saveStoryPrefs,toggleFavourite} from './storyPrefs.js';
import './story-library.css';

const shelves=[
  {id:'original',title:'Original stories',books:storybooks},
  {id:'bible',title:'Bible retellings',books:bibleStorybooks},
];
const lengths=['All lengths','Short','Medium','Long'];
const firstPage={index:0,direction:'open'};
const bookInfo=new Map(shelves.flatMap(shelf=>shelf.books.map(book=>[
  book.id,{pages:storyPages(book),minutes:readingMinutes(book)},
])));

export default function StoryLibrary({go}){
  const [prefs,setPrefs]=useState(()=>loadStoryPrefs());
  const [shelf,setShelf]=useState('original');
  const [length,setLength]=useState(lengths[0]);
  const [favOnly,setFavOnly]=useState(false);
  const [bookId,setBookId]=useState('frog-and-snail');
  const [position,setPosition]=useState(()=>{
    const saved=loadStoryPrefs().positions['frog-and-snail']||0;
    const total=bookInfo.get('frog-and-snail')?.pages.length||1;
    return {index:Math.min(saved,total-1),direction:'open'};
  });
  const heading=useRef(null);
  const shelfHeading=useRef(null);
  const autoTurn=useRef(null);
  const {books}=shelves.find(option=>option.id===shelf);
  const lengthFiltered=length===lengths[0]?books:books.filter(book=>book.length===length);
  const visible=favOnly?lengthFiltered.filter(book=>prefs.favourites.includes(book.id)):lengthFiltered;
  const book=visible.find(item=>item.id===bookId)||visible[0]||books[0];
  const {pages,minutes}=bookInfo.get(book.id);
  const index=Math.min(position.index,pages.length-1);
  const page=pages[index];
  const isLast=index===pages.length-1;
  const isFav=prefs.favourites.includes(book.id);
  const audioUrl=new URL(import.meta.env.BASE_URL+'storybooks/audio/'+book.id+'.m4a',document.baseURI).href;
  const updatePrefs=updater=>{
    setPrefs(current=>{
      const next=typeof updater==='function'?updater(current):updater;
      saveStoryPrefs(next);
      return next;
    });
  };
  const narration=useStoryNarration(storyNarration[book.id],next=>{
    setPosition({index:next,direction:'forward'});
    rememberPage(next);
  },()=>autoTurn.current?.checked);
  const swipe=useStorySwipe(direction=>turn(index+direction));

  function filter(nextShelf,nextLength,nextFavOnly=favOnly){
    narration.stop();
    setShelf(nextShelf);
    setLength(nextLength);
    setFavOnly(nextFavOnly);
    setBookId(null);
    setPosition(firstPage);
  }

  function openBook(id){
    narration.stop();
    const total=bookInfo.get(id)?.pages.length||1;
    const savedIndex=Math.min(prefs.positions[id]||0,total-1);
    setBookId(id);
    setPosition({index:savedIndex,direction:'open'});
    requestAnimationFrame(()=>heading.current?.focus());
  }

  function turn(next){
    if(next<0||next>=pages.length||next===index)return;
    if(narration.state!=='idle')narration.seek(next);
    setPosition({index:next,direction:next<index?'back':'forward'});
    rememberPage(next);
  }

  // A finished story opens at its first page next time.
  function rememberPage(next){
    updatePrefs(current=>saveReadingPosition(current,book.id,next===pages.length-1?0:next));
  }

  const nextBook=visible[(visible.indexOf(book)+1)%visible.length];

  return <div className="studio-stack story-library" data-calm={prefs.calmView?'true':undefined}>
    <SleepStudioNav active="stories" go={go}/>
    <section className="story-library-hero">
      <div>
        <h2>A story before sleep</h2>
        <p>Pick an illustrated story to read together or listen to aloud.</p>
        <button type="button" className="btn story-browse" onClick={()=>shelfHeading.current?.focus()}>Browse stories</button>
      </div>
      <span aria-hidden="true"><BookOpen strokeWidth={1.4}/></span>
    </section>
    <div className="story-library-layout">
      <article className="card story-book-reader" data-cover={book.colour} data-text={prefs.largeText?'large':undefined} aria-labelledby="reading-title">
        <audio {...narration.audioProps} src={audioUrl}/>
        <header className="story-book-heading">
          <div><h2 id="reading-title" tabIndex={-1} ref={heading}>{book.title}</h2>
            <p className="contextline">{book.length} · About {minutes} min{book.chapters.length>1?' · '+book.chapters.length+' chapters':''}</p></div>
          <button type="button" className="btn story-fav-btn" aria-pressed={isFav}
            onClick={()=>updatePrefs(current=>toggleFavourite(current,book.id))}>
            <Star size={15} fill={isFav?'currentColor':'none'}/>{isFav?'Favourited':'Favourite'}
          </button>
        </header>
        <div className="story-reader-controls">
          <div className="story-voice-buttons">
            <button type="button" className="btn primary"
              onClick={()=>narration.state==='idle'?narration.play(index):narration.togglePause()}>
              {narration.state==='playing'?<Pause size={16}/>:narration.state==='paused'?<Play size={16}/>:<Volume2 size={16}/>}
              {narration.state==='playing'?'Pause narration':narration.state==='paused'?'Resume narration':'Read aloud quietly'}
            </button>
            {narration.state!=='idle'&&<button type="button" className="btn" onClick={narration.stop} aria-label="Stop narration"><Square size={16}/></button>}
          </div>
          <div className="story-pref-controls" role="group" aria-label="Local reading preferences">
            <button type="button" className="btn" aria-pressed={prefs.calmView}
              onClick={()=>updatePrefs(current=>({...current,calmView:!current.calmView}))}>
              <BookOpen size={15}/>Calm reading view
            </button>
            <button type="button" className="btn" aria-pressed={prefs.largeText}
              onClick={()=>updatePrefs(current=>({...current,largeText:!current.largeText}))}>
              <Type size={15}/>Large text
            </button>
          </div>
          <label className="story-auto-turn"><input type="checkbox" ref={autoTurn} defaultChecked/>Auto-turn pages</label>
          {book.chapters.length>1&&<label className="story-chapter-select">Chapter
            <select value={page.chapterIndex} onChange={event=>turn(pages.findIndex(part=>part.chapterIndex===Number(event.target.value)))}>
              {book.chapters.map((part,chapterIndex)=><option value={chapterIndex} key={part.title}>{chapterIndex+1}. {part.title}</option>)}
            </select>
          </label>}
        </div>
        {index>0&&<div className="story-resume-bar">
          <span className="pill story-progress-badge">Resume · Page {index+1} of {pages.length}</span>
          <button type="button" className="link" onClick={()=>turn(0)}><RotateCcw size={13}/>Start from page 1</button>
        </div>}
        {narration.message&&<p className="contextline" role="status">{narration.message}</p>}
        <div className="story-paper-perspective" {...swipe}>
          <div className="story-paper" key={book.id+'-'+index} data-turn={position.direction}>
            <StoryIllustration book={book} scene={page.scene}/>
            <section className="story-book-prose">
              {page.title!==book.title&&<h3>{page.title}</h3>}
              {page.text.split('\n\n').map((paragraph,paragraphIndex)=><p key={paragraphIndex}>{paragraph}</p>)}
            </section>
          </div>
        </div>
        <div className="story-reader-pagination">
          <button type="button" className="btn" disabled={index===0}
            onClick={()=>turn(index-1)}><ChevronLeft size={17}/>Previous page</button>
          <p className="story-page-count" aria-live="polite">Page {index+1} of {pages.length}</p>
          <button type="button" className="btn" disabled={isLast}
            onClick={()=>turn(index+1)}>Next page<ChevronRight size={17}/></button>
        </div>
        {isLast&&<div className="story-finished" role="group" aria-label="After this story">
          {nextBook&&nextBook.id!==book.id&&<button type="button" className="btn" onClick={()=>openBook(nextBook.id)}><BookOpen size={16}/>Next: {nextBook.title}</button>}
          <button type="button" className="btn" onClick={()=>turn(0)}><RotateCcw size={15}/>Read again</button>
          <button type="button" className="btn" onClick={()=>go('Sleep sounds')}><MoonStar size={16}/>Sleep sounds</button>
        </div>}
        {pages.length>1&&<p className="story-swipe-hint">Swipe left or right to turn pages</p>}
      </article>
      <section className="card stack story-shelf" aria-label="Story library">
        <h2 tabIndex={-1} ref={shelfHeading}>Story library</h2>
        <div className="seg" role="group" aria-label="Story collections">
          {shelves.map(option=><button key={option.id} type="button"
            aria-pressed={shelf===option.id} onClick={()=>filter(option.id,lengths[0])}>{option.title}</button>)}
        </div>
        <div className="wrap story-lengths" role="group" aria-label="Story length">
          {shelf==='original'&&lengths.map(option=><button type="button" key={option} className="btn"
            aria-pressed={length===option} onClick={()=>filter(shelf,option)}>{option}</button>)}
          <button type="button" className="btn story-fav-filter" aria-pressed={favOnly}
            onClick={()=>filter(shelf,length,!favOnly)}>
            <Star size={14} fill={favOnly?'currentColor':'none'}/>Favourites only
          </button>
        </div>
        {visible.length?<ul className="story-book-list">
          {visible.map(item=>{
            const total=bookInfo.get(item.id).pages.length;
            const savedPage=Math.min(prefs.positions[item.id]||0,total-1);
            const starred=prefs.favourites.includes(item.id);
            return <li key={item.id}>
              <button type="button" className="story-book" data-cover={item.colour}
                aria-current={item.id===book.id?'true':undefined} onClick={()=>openBook(item.id)}>
                <StoryIllustration book={item} scene={bookInfo.get(item.id).pages[0].scene} thumbnail/>
                <span><strong>{item.title}{starred&&<Star className="story-shelf-star" size={12} fill="currentColor" aria-label="Favourited"/>}</strong><small>{item.blurb}</small><small id={'book-info-'+item.id}>{item.length} · About {bookInfo.get(item.id).minutes} min{savedPage>0?` · Page ${savedPage+1} of ${total}`:''}</small></span>
              </button>
            </li>;
          })}
        </ul>:<p className="empty">No favourite stories saved yet.</p>}
        {shelf==='original'&&<a className="link" href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">Original story text · CC0 1.0</a>}
      </section>
    </div>
  </div>;
}
