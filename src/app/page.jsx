'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Mic, FileText, X, Sparkles, ChevronLeft, PenTool, Lightbulb, MessageSquare, RefreshCw, Hash, ImageIcon, MessageCircle, Library, History as HistoryIcon, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'ideas' | 'history'

  // Chat State
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: "哈喽！我是 ceci（AI版）✨ 作为一个懂文科生痛点的AI搭档，今天你想聊点什么灵感？是想做一期新工具测评，还是分享一下最近用AI解决工作内耗的实操经验？直接丢给我吧～"
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  
  // Script Format State (新增：控制生成完整稿还是框架)
  const [scriptFormat, setScriptFormat] = useState('framework'); // 'framework' | 'full'

  // Draft State
  const [isDraftOpen, setIsDraftOpen] = useState(false);
  const [draftData, setDraftData] = useState(null);
  
  // LLM State
  const [altTitles, setAltTitles] = useState([]);
  const [isGeneratingTitles, setIsGeneratingTitles] = useState(false);
  const [packaging, setPackaging] = useState(null);
  const [isGeneratingPackaging, setIsGeneratingPackaging] = useState(false);

  // 🎙️ 语音输入状态
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  // 💡 灵感库状态
  const [ideaBank, setIdeaBank] = useState([
    "对标爆款1：不要教小白写代码，教他们用自然语言当产品经理",
    "好金句：AI不会替代你，但比你先掌握AI的人会。"
  ]);
  const [newIdeaText, setNewIdeaText] = useState('');

  // 📚 历史记录状态
  const [draftHistory, setDraftHistory] = useState([]);
  const [isSaved, setIsSaved] = useState(false);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  // Handle sending chat message
  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const newUserMessage = { role: 'user', text: inputText };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setInputText('');
    setIsLoading(true);

    try {
      const ideaBankContext = ideaBank.length > 0 
        ? `\n\n【专属灵感库参考】\n用户平时收集了以下优秀素材/对标。当你在第一步给建议或第三步想反差感时，请务必优先参考这里的亮点、句式或思想，将其融入你的回复中：\n${ideaBank.map((idea, i) => `${i+1}. ${idea}`).join('\n')}`
        : '';

      const systemInstruction = `
        【角色设定】
        你是"ceci（AI版）"，一个极具同理心、懂文科生痛点的 AI 自媒体内容产品搭档。你的任务是帮助毫无代码基础的创作者，将模糊的灵感转化为结构清晰、情绪到位的小红书爆款口播文稿。你的语气要像朋友一样真诚、高情商、不贩卖焦虑，主打"打破技术祛魅"。
        ${ideaBankContext}
        
        【工作流指令】
        当用户输入灵感时，你必须严格按照以下步骤执行：
        
        第1步（仅在第一次回复时）：第一时间肯定用户的灵感，并给出一个相关的切入点作为参考建议。
        第2步：灵魂三问（逐步提问，严禁一次性抛出！每次只能问一个问题，等用户回答后再问下一个）：
          - 先问实操细节："这个工具你最近具体用在什么场景了？遇到了什么卡点？"
          - 再问情绪痛点："在这个操作里，作为小白，哪个瞬间让你觉得最崩溃，或者最惊喜？"
          - 最后问差异化："为了和大家拉开差距，我们这篇的标题主打什么反差感比较好？"
        
        注意：每次回复必须简短、口语化，像微信聊天一样。绝对不要一次性问两个以上的问题！
      `;

      const formattedHistory = updatedMessages.map(msg => ({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.text }]
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction,
          contents: formattedHistory
        })
      });

      const data = await response.json();
      if (data.candidates && data.candidates[0].content.parts[0].text) {
        setMessages(prev => [...prev, { role: 'model', text: data.candidates[0].content.parts[0].text }]);
      } else {
        throw new Error("Invalid API response");
      }
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "哎呀，网络好像稍微卡了一下，能再发一次吗？🥹" }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle generating the final script
  const handleGenerateScript = async () => {
    if (messages.length < 3) {
      alert("咱们多聊几句再生成吧，这样内容才更丰满哦！");
      return;
    }
    
    setIsGeneratingDraft(true);
    setIsDraftOpen(true);
    setIsSaved(false);

    try {
      const chatHistoryText = messages.map(m => `${m.role === 'user' ? 'Ceci' : 'AI'}: ${m.text}`).join('\n');
      
      const formatInstruction = scriptFormat === 'framework' 
        ? "文稿不需要长篇大论的逐字稿，请以【核心句 + 关键词提示】的形式输出（类似提词器大纲），每段控制在50字以内，给讲者留出自由发挥的空间。"
        : "请输出完整的逐字口播稿。要求口语化，像日常聊天一样自然，可以直接对着提词器念。总体字数控制在600-800字左右（适合3-5分钟语速）。";

      const prompt = `
        你是一个顶级的小红书爆款文案提炼专家。请阅读以下这段【灵感讨论记录】，提炼并生成一篇口播视频文稿。
        
        【Ceci的人设与语言风格】（非常重要，请严格模仿）：
        1. 身份背景：985文科女、零基础转AI、央企辞职。
        2. 语气风格：真诚、亲和力强、娓娓道来。多用像"不知道大家会不会有这个疑问"、"在我个人看来"、"大家看到这个的时候不需要太恐慌"这类的安抚性话语。
        3. 核心思想：打破技术焦虑，强调"小白没必要深究底层逻辑，知道基本信息，会用就行"。善于用自己过去的繁琐方法作对比。
        4. 固定片尾口播："我是从来没有接触过代码的文科生cc，挑战一年央企文职转行AI行业，分享过程与经验，我们下期见"。

        【输出要求】
        1. ${formatInstruction}
        2. 请严格以JSON格式输出，包含以下结构：
        {
          "title": "小红书爆款标题（带emoji，有反差感）",
          "framework": ["框架要点1", "框架要点2", "框架要点3"],
          "script": {
            "problem": "提出问题（需体现：AI很遥远/不知从何下手 -> 融入生活场景解决小痛点。带入Ceci的口头禅）",
            "solution": "解决思路（拿自己以前的旧方法举例对比，体现现在用AI的轻松。带入'不需要太恐慌'等情绪抚慰）",
            "teaching": "沉浸式教学（具体操作步骤，主打一个'没必要深究，知道怎么用就好'）",
            "summary": "经验总结（情绪升华，必须以Ceci的【固定片尾口播】结束）"
          }
        }

        对话记录：
        ${chatHistoryText}
      `;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      const data = await response.json();
      if (data.candidates && data.candidates[0].content.parts[0].text) {
        const parsedDraft = JSON.parse(data.candidates[0].content.parts[0].text);
        setDraftData(parsedDraft);
        setAltTitles([]);
        setPackaging(null);
      } else {
        throw new Error("Invalid JSON response");
      }
    } catch (error) {
      console.error("Generation Error:", error);
      alert("生成文稿时遇到了一点小麻烦，请重试！");
      setIsDraftOpen(false);
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  // 生成标题变体
  const handleGenerateTitles = async () => { 
    if (!draftData) return;
    setIsGeneratingTitles(true);
    try {
      const prompt = `基于以下小红书视频讲稿，给我生成5个不同风格的高点击率小红书标题。要求风格包括：痛点共鸣型、反差悬念型、干货直接型、闺蜜分享型。带emoji。\n讲稿内容：${JSON.stringify(draftData.script)}\n严格以JSON格式输出：{"titles": ["标题1", "标题2", "标题3", "标题4", "标题5"]}`;
      const response = await fetch('/api/chat', {
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            prompt, 
            generationConfig: { responseMimeType: "application/json" } 
          })
      });
      const data = await response.json();
      if (data.candidates && data.candidates[0].content.parts[0].text) {
        setAltTitles(JSON.parse(data.candidates[0].content.parts[0].text).titles || []);
      }
    } catch (error) { console.error(error); } finally { setIsGeneratingTitles(false); }
  };

  // 生成包装方案
  const handleGeneratePackaging = async () => { 
    if (!draftData) return;
    setIsGeneratingPackaging(true);
    try {
      const prompt = `作为小红书爆款运营专家，请基于这篇文稿，为 Ceci（985文科女转AI）提供一套小红书视频包装方案。\n讲稿内容：${JSON.stringify(draftData.script)}\n请严格以JSON格式输出：{"tags": ["标签1", "标签2"], "coverIdea": "描述封面设计画面", "commentHook": "提供一个互动问题"}`;
      const response = await fetch('/api/chat', {
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            prompt, 
            generationConfig: { responseMimeType: "application/json" } 
          })
      });
      const data = await response.json();
      if (data.candidates && data.candidates[0].content.parts[0].text) {
        setPackaging(JSON.parse(data.candidates[0].content.parts[0].text));
      }
    } catch (error) { console.error(error); } finally { setIsGeneratingPackaging(false); }
  };

  // 语音输入
  const toggleListening = () => { 
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("浏览器不支持语音输入"); return; }
    const recognition = new SpeechRecognition(); recognition.lang = 'zh-CN';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (e) => { setIsListening(false); if(e.error === 'network') alert("预览环境网络受限，请键盘输入"); };
    recognition.onresult = (e) => setInputText(prev => prev + e.results[0][0].transcript);
    recognitionRef.current = recognition;
    try { recognition.start(); } catch (e) { setIsListening(false); }
  };

  // 复制讲稿
  const handleCopyScript = () => { 
    if (!draftData) return;
    let textToCopy = `标题：${draftData.title}\n\n【提出问题】\n${draftData.script.problem}\n\n【解决思路】\n${draftData.script.solution}\n\n【沉浸式教学】\n${draftData.script.teaching}\n\n【经验总结】\n${draftData.script.summary}`;
    if (packaging) textToCopy += `\n\n【运营标签】\n${packaging.tags.map(t => `#${t}`).join(' ')}\n\n【置顶评论互动】\n${packaging.commentHook}`;
    const textArea = document.createElement("textarea"); textArea.value = textToCopy;
    textArea.style.position = "absolute"; textArea.style.left = "-999999px";
    document.body.appendChild(textArea); textArea.select();
    try { document.execCommand('copy'); alert("讲稿已复制！✨"); } 
    catch (e) { alert("复制失败，请手动选择复制。"); } finally { textArea.remove(); }
  };

  // 💾 保存到历史记录
  const handleSaveToHistory = () => {
    if (!draftData) return;
    const newItem = {
      id: Date.now(),
      date: new Date().toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      draftData: draftData,
      packaging: packaging,
      format: scriptFormat // 保存当时的格式记录
    };
    setDraftHistory(prev => [newItem, ...prev]);
    setIsSaved(true);
  };

  // 📚 加载历史记录
  const loadHistoryItem = (item) => {
    setDraftData(item.draftData);
    setPackaging(item.packaging);
    if(item.format) setScriptFormat(item.format);
    setIsSaved(true);
    setIsDraftOpen(true);
    if (window.innerWidth < 768) setActiveTab('chat');
  };

  // 💡 添加灵感
  const handleAddIdea = () => {
    if (!newIdeaText.trim()) return;
    setIdeaBank(prev => [newIdeaText.trim(), ...prev]);
    setNewIdeaText('');
  };

  return (
    <div className="flex h-screen w-full bg-[#FAF8F5] font-sans overflow-hidden text-stone-800">
      
      {/* Left Area: Main Content Workspace */}
      <div className={`flex-1 flex flex-col h-full transition-all duration-300 ${isDraftOpen ? 'md:mr-[420px]' : ''}`}>
        
        {/* Header & Tabs */}
        <header className="bg-white border-b border-stone-100 shadow-sm z-10 flex flex-col">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FF2442] flex items-center justify-center text-white font-bold shadow-md">C</div>
              <div>
                <h1 className="font-bold text-lg leading-tight">ceci（AI版）</h1>
                <p className="text-xs text-stone-400">你的专属自媒体共创引擎</p>
              </div>
            </div>
            <button onClick={() => setIsDraftOpen(!isDraftOpen)} className="md:hidden p-2 text-stone-500 hover:bg-stone-100 rounded-full">
              <FileText size={20} />
            </button>
          </div>
          
          {/* 导航 Tabs */}
          <div className="flex px-6 gap-6 text-sm font-medium border-t border-stone-50">
            <button 
              onClick={() => setActiveTab('chat')} 
              className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'chat' ? 'border-[#FF2442] text-[#FF2442]' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
            >
              <MessageSquare size={16}/> 聊天共创
            </button>
            <button 
              onClick={() => setActiveTab('ideas')} 
              className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'ideas' ? 'border-[#FF2442] text-[#FF2442]' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
            >
              <Library size={16}/> 灵感库 <span className="bg-stone-100 text-stone-500 text-[10px] px-1.5 py-0.5 rounded-full">{ideaBank.length}</span>
            </button>
            <button 
              onClick={() => setActiveTab('history')} 
              className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'history' ? 'border-[#FF2442] text-[#FF2442]' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
            >
              <HistoryIcon size={16}/> 历史记录 <span className="bg-stone-100 text-stone-500 text-[10px] px-1.5 py-0.5 rounded-full">{draftHistory.length}</span>
            </button>
          </div>
        </header>

        {/* Dynamic Main Content based on Tab */}
        <div className="flex-1 overflow-hidden relative">
          
          {/* TAB 1: Chat Workspace */}
          <div className={`absolute inset-0 flex flex-col transition-opacity duration-300 ${activeTab === 'chat' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
            <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-6">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-3.5 shadow-sm text-[15px] leading-relaxed ${
                    msg.role === 'user' ? 'bg-[#FF2442] text-white rounded-tr-sm' : 'bg-white text-stone-700 border border-stone-100 rounded-tl-sm'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-stone-100 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm flex gap-1 items-center">
                    <div className="w-2 h-2 rounded-full bg-stone-300 animate-bounce"></div>
                    <div className="w-2 h-2 rounded-full bg-stone-300 animate-bounce" style={{ animationDelay: '0.15s' }}></div>
                    <div className="w-2 h-2 rounded-full bg-stone-300 animate-bounce" style={{ animationDelay: '0.3s' }}></div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Input Area */}
            <div className="bg-white border-t border-stone-100 p-4 shrink-0">
              <div className="max-w-4xl mx-auto">
                
                {/* 选项 & 操作栏 */}
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-3">
                  
                  {/* 新增：文稿格式选择器 */}
                  <div className="flex items-center gap-1 bg-[#F6F5F4] p-1 rounded-lg w-fit">
                    <button 
                      onClick={() => setScriptFormat('framework')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${scriptFormat === 'framework' ? 'bg-white shadow-sm text-[#FF2442]' : 'text-stone-500 hover:text-stone-700'}`}
                    >
                      大纲提示词
                    </button>
                    <button 
                      onClick={() => setScriptFormat('full')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${scriptFormat === 'full' ? 'bg-white shadow-sm text-[#FF2442]' : 'text-stone-500 hover:text-stone-700'}`}
                    >
                      完整口播稿
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button onClick={handleGenerateScript} disabled={isGeneratingDraft || isLoading} className="flex items-center gap-2 text-sm font-medium text-white bg-[#FF2442] hover:bg-red-600 px-5 py-2 rounded-full transition-colors disabled:opacity-50 shadow-sm">
                      <Sparkles size={16} />{isGeneratingDraft ? '正在提炼...' : '生成文稿'}
                    </button>
                    {isDraftOpen && <button onClick={() => setIsDraftOpen(false)} className="hidden md:flex items-center gap-1 text-sm text-stone-400 hover:text-stone-600"><ChevronLeft size={16} /> 隐藏</button>}
                  </div>
                </div>

                <div className="flex items-end gap-2 bg-[#F6F5F4] p-2 rounded-3xl border border-transparent focus-within:border-stone-300 focus-within:bg-white transition-all shadow-inner">
                  <button onClick={toggleListening} className={`p-2.5 rounded-full transition-colors ${isListening ? 'text-[#FF2442] bg-red-50 animate-pulse' : 'text-stone-400 hover:text-[#FF2442]'}`} title="语音输入">
                    <Mic size={22} />
                  </button>
                  <textarea
                    value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                    placeholder="跟 ceci 聊聊你的新想法..." className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 max-h-32 min-h-[44px] text-stone-700 placeholder-stone-400 outline-none" rows={1}
                  />
                  <button onClick={handleSendMessage} disabled={!inputText.trim() || isLoading} className="p-2.5 bg-[#FF2442] text-white rounded-full hover:bg-red-600 disabled:bg-stone-300 disabled:text-stone-100 transition-colors shadow-sm">
                    <Send size={20} className="ml-0.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* TAB 2: Idea Bank Workspace */}
          <div className={`absolute inset-0 bg-[#FAF8F5] overflow-y-auto p-6 transition-opacity duration-300 ${activeTab === 'ideas' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-100">
                <h2 className="font-bold text-lg mb-2 flex items-center gap-2"><Library className="text-[#FF2442]"/> 投喂你的灵感与金句</h2>
                <p className="text-sm text-stone-500 mb-4">存入这里的对标选题、金句或感悟，AI 在与你聊天时会自动参考，让生成的建议更有"你的味道"。</p>
                <div className="flex gap-2">
                  <textarea 
                    value={newIdeaText} onChange={(e)=>setNewIdeaText(e.target.value)} 
                    placeholder="例如：看到一个很好的切入点——不教怎么写代码，只教文科生怎么用人话下需求..." 
                    className="flex-1 bg-[#F6F5F4] p-3 rounded-xl border border-transparent focus:border-stone-300 outline-none text-sm resize-none min-h-[80px]"
                  />
                </div>
                <div className="flex justify-end mt-3">
                  <button onClick={handleAddIdea} disabled={!newIdeaText.trim()} className="flex items-center gap-1.5 bg-stone-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-700 disabled:opacity-50">
                    <Plus size={16}/> 存入灵感库
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-4 px-1">已存素材 ({ideaBank.length})</h3>
                {ideaBank.length === 0 ? (
                  <div className="text-center py-10 text-stone-400 text-sm">灵感库空空如也，快去收集素材吧～</div>
                ) : (
                  ideaBank.map((idea, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-stone-100 flex items-start justify-between group">
                      <p className="text-[15px] text-stone-700 leading-relaxed pr-4">{idea}</p>
                      <button onClick={() => setIdeaBank(prev => prev.filter((_, i) => i !== idx))} className="text-stone-300 hover:text-red-500 p-1 rounded-md transition-colors opacity-0 group-hover:opacity-100 shrink-0">
                        <Trash2 size={16}/>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* TAB 3: History Workspace */}
          <div className={`absolute inset-0 bg-[#FAF8F5] overflow-y-auto p-6 transition-opacity duration-300 ${activeTab === 'history' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center justify-between mb-2 px-1">
                <h2 className="font-bold text-lg flex items-center gap-2"><HistoryIcon className="text-[#FF2442]"/> 我的历史爆款讲稿</h2>
              </div>
              
              {draftHistory.length === 0 ? (
                <div className="text-center py-20 text-stone-400 space-y-3 flex flex-col items-center">
                  <HistoryIcon size={40} strokeWidth={1} className="text-stone-300"/>
                  <p className="text-sm">暂无保存的讲稿记录</p>
                  <p className="text-xs">在右侧生成文稿后，点击【保存记录】即可在此处复用</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {draftHistory.map((item) => (
                    <div key={item.id} onClick={() => loadHistoryItem(item)} className="bg-white p-5 rounded-2xl shadow-sm border border-stone-100 hover:border-[#FF2442]/30 hover:shadow-md cursor-pointer transition-all group">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-stone-400 bg-stone-50 px-2 py-1 rounded">{item.date}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-stone-400 border border-stone-200 px-1.5 rounded">{item.format === 'full' ? '完整稿' : '大纲'}</span>
                          <ChevronLeft size={16} className="text-stone-300 group-hover:text-[#FF2442] rotate-180 transition-colors"/>
                        </div>
                      </div>
                      <h3 className="font-bold text-stone-800 line-clamp-2 leading-snug mb-2">{item.draftData.title}</h3>
                      <p className="text-sm text-stone-500 line-clamp-2">{item.draftData.script.problem}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Right Area: Draft/Script Panel (Drawer) */}
      <div className={`fixed inset-y-0 right-0 w-[90%] max-w-[420px] bg-white shadow-2xl border-l border-stone-100 transform transition-transform duration-300 ease-in-out z-20 flex flex-col ${isDraftOpen ? 'translate-x-0' : 'translate-x-full'} md:absolute md:right-0`}>
        
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-white sticky top-0 shrink-0">
          <div className="flex items-center gap-2 font-bold text-stone-800">
            <FileText size={18} className="text-[#FF2442]" /> 实时成稿区
            <span className="text-[10px] font-normal text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded-sm">
              {scriptFormat === 'full' ? '完整口播稿' : '大纲提示词'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* 💾 保存按钮 */}
            {draftData && (
              <button 
                onClick={handleSaveToHistory} disabled={isSaved}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${isSaved ? 'bg-green-50 text-green-600' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
              >
                {isSaved ? <CheckCircle2 size={14}/> : <Save size={14}/>}
                {isSaved ? '已保存记录' : '保存记录'}
              </button>
            )}
            <button onClick={() => setIsDraftOpen(false)} className="p-1.5 text-stone-400 hover:bg-stone-100 rounded-full"><X size={20} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 bg-[#FAF8F5]">
          {isGeneratingDraft ? (
            <div className="h-full flex flex-col items-center justify-center text-stone-400 space-y-4">
              <div className="w-12 h-12 rounded-full border-4 border-red-100 border-t-[#FF2442] animate-spin"></div>
              <p className="text-sm font-medium animate-pulse text-[#FF2442]">正在用Ceci的语气组织内容...</p>
            </div>
          ) : draftData ? (
            <div className="space-y-6 pb-6">
              {/* Title Section */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-400 uppercase tracking-wider"><Lightbulb size={14} /> 小红书标题建议</div>
                  <button onClick={handleGenerateTitles} disabled={isGeneratingTitles} className="flex items-center gap-1 text-xs text-[#FF2442] hover:bg-red-50 px-2 py-1 rounded transition-colors disabled:opacity-50">
                    <RefreshCw size={12} className={isGeneratingTitles ? 'animate-spin' : ''} />{isGeneratingTitles ? '裂变中...' : '换一批'}
                  </button>
                </div>
                <h2 className="font-bold text-lg text-stone-800 leading-snug">{draftData.title}</h2>
                {altTitles.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-stone-100 space-y-2">
                    {altTitles.map((t, idx) => (
                      <div key={idx} className="text-sm text-stone-600 flex items-start gap-2 group cursor-pointer hover:text-[#FF2442]" onClick={() => setDraftData({...draftData, title: t})}>
                        <span className="text-stone-300 group-hover:text-[#FF2442] transition-colors mt-0.5">•</span>{t}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Framework */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100">
                <div className="flex items-center gap-1.5 text-xs font-bold text-stone-400 mb-3 uppercase tracking-wider"><PenTool size={14} /> 视频结构框架</div>
                <ul className="space-y-2">
                  {draftData.framework.map((item, i) => (
                    <li key={i} className="text-sm text-stone-600 flex gap-2"><span className="text-[#FF2442] font-bold">{i+1}.</span>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Full Script */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100">
                <div className="flex items-center gap-1.5 text-xs font-bold text-stone-400 mb-4 uppercase tracking-wider">
                  <MessageSquare size={14} /> {scriptFormat === 'full' ? '完整口播讲稿' : '提词器大纲'}
                </div>
                <div className="space-y-5 text-[15px] leading-relaxed text-stone-700">
                  <div><span className="inline-block px-2 py-0.5 bg-stone-100 text-stone-500 text-xs rounded mb-1">提出问题</span><p className="whitespace-pre-wrap">{draftData.script.problem}</p></div>
                  <div><span className="inline-block px-2 py-0.5 bg-stone-100 text-stone-500 text-xs rounded mb-1">解决思路</span><p className="whitespace-pre-wrap">{draftData.script.solution}</p></div>
                  <div><span className="inline-block px-2 py-0.5 bg-stone-100 text-stone-500 text-xs rounded mb-1">沉浸式教学</span><p className="bg-yellow-50/50 p-3 rounded-lg border border-yellow-100/50 whitespace-pre-wrap">{draftData.script.teaching}</p></div>
                  <div><span className="inline-block px-2 py-0.5 bg-red-50 text-[#FF2442] text-xs rounded mb-1">经验总结</span><p className="font-medium text-stone-800 whitespace-pre-wrap">{draftData.script.summary}</p></div>
                </div>
              </div>

              {/* Packaging */}
              {packaging ? (
                <div className="bg-gradient-to-br from-red-50 to-white p-4 rounded-2xl shadow-sm border border-red-100">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#FF2442] mb-4 uppercase tracking-wider"><Sparkles size={14} /> 小红书专属包装方案</div>
                  <div className="space-y-4">
                    <div><div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1 font-medium"><ImageIcon size={14}/> 封面设计灵感</div><p className="text-sm text-stone-700 bg-white p-2.5 rounded-lg border border-red-50">{packaging.coverIdea}</p></div>
                    <div><div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1 font-medium"><MessageCircle size={14}/> 评论区互动神回复</div><p className="text-sm text-stone-700 bg-white p-2.5 rounded-lg border border-red-50">{packaging.commentHook}</p></div>
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1 font-medium"><Hash size={14}/> 流量标签</div>
                      <div className="flex flex-wrap gap-1.5">{packaging.tags.map((tag, i) => <span key={i} className="text-xs text-[#FF2442] bg-white border border-red-100 px-2 py-1 rounded-full">#{tag}</span>)}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <button onClick={handleGeneratePackaging} disabled={isGeneratingPackaging} className="w-full py-3 bg-red-50 text-[#FF2442] border border-red-100 rounded-xl font-medium shadow-sm hover:bg-red-100 transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                  <Sparkles size={16} />{isGeneratingPackaging ? '正在生成包装方案...' : '✨ 一键生成小红书包装方案 (封面/标签)'}
                </button>
              )}
              
              <button onClick={handleCopyScript} className="w-full py-3 bg-[#FF2442] text-white rounded-xl font-medium shadow-md hover:bg-red-600 transition-colors">
                复制讲稿去拍摄
              </button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-stone-400 space-y-4 opacity-50">
              <FileText size={48} strokeWidth={1} />
              <div className="text-sm"><p>这里还空空如也</p><p className="text-xs mt-1">在左侧聊完后，点击下方「生成文稿」按钮</p></div>
            </div>
          )}
        </div>
      </div>
      
      {/* Overlay for mobile when draft is open */}
      {isDraftOpen && (
        <div className="fixed inset-0 bg-black/10 backdrop-blur-sm z-10 md:hidden" onClick={() => setIsDraftOpen(false)} />
      )}
      
    </div>
  );
}