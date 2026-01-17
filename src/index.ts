import { MOCK_FEEDBACK } from './data';

interface Env {
  DB: D1Database;
  AI: any;
}


function calculatePriority(feedback: any): number {
  let score = 0;
  
  // Sentiment weight
  if (feedback.sentiment === 'NEGATIVE') score += 50;
  else if (feedback.sentiment === 'POSITIVE') score += 10;
  
  // Source weight
  const weights: Record<string, number> = {
    'Support Ticket': 40, 'GitHub Issue': 35, 'Email': 30, 'Discord': 25, 'Twitter': 15
  };
  score += weights[feedback.source] || 20;
  
  // Urgent keywords
  const urgent = ['broken', 'error', 'crash', "can't", 'critical', 'blocking', 'unusable', 'failed'];
  score += urgent.filter(w => feedback.content.toLowerCase().includes(w)).length * 15;
  
  // Impact keywords
  const impact = ['everyone', 'all users', 'team', 'company', 'entire', 'whole'];
  score += impact.filter(w => feedback.content.toLowerCase().includes(w)).length * 20;
  
  return Math.min(score, 100);
}

function extractCategory(content: string): string {
  const lower = content.toLowerCase();
  if (lower.match(/error|bug|crash|502/)) return 'Bug/Error';
  if (lower.match(/slow|performance|load/)) return 'Performance';
  if (lower.match(/documentation|docs|confusing/)) return 'Documentation';
  if (lower.match(/pricing|cost|limit/)) return 'Pricing';
  if (lower.match(/support|help/)) return 'Support';
  return 'General';
}

function cosineSimilarity(text1: string, text2: string): number {
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);
  const allWords = [...new Set([...words1, ...words2])];
  
  const vec1 = allWords.map(w => words1.filter(x => x === w).length);
  const vec2 = allWords.map(w => words2.filter(x => x === w).length);
  
  const dot = vec1.reduce((sum, v, i) => sum + v * vec2[i], 0);
  const mag1 = Math.sqrt(vec1.reduce((sum, v) => sum + v * v, 0));
  const mag2 = Math.sqrt(vec2.reduce((sum, v) => sum + v * v, 0));
  
  return mag1 && mag2 ? dot / (mag1 * mag2) : 0;
}


function correctSentiment(content: string, aiSentiment: string): string {
  const lower = content.toLowerCase();
  
  // Strong positive indicators
  const strongPositive = [
    'love', 'amazing', 'fantastic', 'excellent', 'outstanding', 'incredible', 
    'best', 'awesome', 'brilliant', 'perfect', 'wonderful', 'great job',
    'thank you', 'thanks for', 'appreciate', 'impressed', 'thrilled'
  ];
  
  // Strong negative indicators
  const strongNegative = [
    'critical', 'broken', 'terrible', 'awful', 'unusable', 'blocking', 
    'urgent', 'crash', 'failed', 'error', 'bug', 'issue', 'problem',
    'frustrated', 'angry', 'disappointed'
  ];
  
  const hasStrongPositive = strongPositive.some(word => lower.includes(word));
  const hasStrongNegative = strongNegative.some(word => lower.includes(word));
  
  // If strong positive words and no strong negative words, override to POSITIVE
  if (hasStrongPositive && !hasStrongNegative) {
    return 'POSITIVE';
  }
  
  // If strong negative words, override to NEGATIVE
  if (hasStrongNegative) {
    return 'NEGATIVE';
  }
  
  // Otherwise, trust the AI
  return aiSentiment;
}


export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }

    const json = (data: any) => new Response(JSON.stringify(data), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    });

    try {
      // Initialize mock data
      if (url.pathname === '/api/init' && request.method === 'POST') {
        await env.DB.prepare('DELETE FROM feedback').run();
        
        const now = Date.now();
        const stmt = env.DB.prepare(
          'INSERT INTO feedback (source, content, author, created_at) VALUES (?, ?, ?, ?)'
        );
        
        const batch = MOCK_FEEDBACK.map(f => {
          const timestamp = new Date(now - f.daysAgo * 86400000).toISOString();
          return stmt.bind(f.source, f.content, f.author, timestamp);
        });
        
        await env.DB.batch(batch);
        return json({ success: true, count: MOCK_FEEDBACK.length });
      }

      // Analyze with AI
      if (url.pathname === '/api/analyze' && request.method === 'POST') {
        const { results } = await env.DB.prepare(
          'SELECT * FROM feedback WHERE sentiment IS NULL'
        ).all();
        
        
        const batchSize = 5;
        for (let i = 0; i < results.length; i += batchSize) {
          const batch = results.slice(i, i + batchSize);
          
          await Promise.all(batch.map(async (row: any) => {
            try {
              const aiResult = await env.AI.run('@cf/huggingface/distilbert-sst-2-int8', {
                text: row.content
              });
              
              // Get AI sentiment then apply correction
              const aiSentiment = aiResult[0]?.label || 'NEUTRAL';
              const sentiment = correctSentiment(row.content, aiSentiment);
              
              const category = extractCategory(row.content);
              const priority = calculatePriority({ ...row, sentiment, category });
              
              await env.DB.prepare(
                'UPDATE feedback SET sentiment = ?, category = ?, priority = ? WHERE id = ?'
              ).bind(sentiment, category, priority, row.id).run();
            } catch (err) {
              console.error(`AI failed for ${row.id}:`, err);
            }
          }));
        }
        
        // Calculate stats
        const { results: all } = await env.DB.prepare('SELECT sentiment, priority FROM feedback').all();
        const stats = {
          total: all.length,
          positive: all.filter((r: any) => r.sentiment === 'POSITIVE').length,
          negative: all.filter((r: any) => r.sentiment === 'NEGATIVE').length,
          neutral: all.filter((r: any) => r.sentiment === 'NEUTRAL').length,
          highPriority: all.filter((r: any) => r.priority >= 70).length
        };
        
        await env.DB.prepare(
          'INSERT INTO analysis_results (total_feedback, positive_count, negative_count, neutral_count, high_priority_count) VALUES (?, ?, ?, ?, ?)'
        ).bind(stats.total, stats.positive, stats.negative, stats.neutral, stats.highPriority).run();
        
        return json({ ...stats, analyzed: results.length });
      }

      // Get dashboard data
      if (url.pathname === '/api/dashboard' && request.method === 'GET') {
        const [feedbackResult, analysisResult] = await Promise.all([
          env.DB.prepare('SELECT * FROM feedback ORDER BY priority DESC, created_at DESC').all(),
          env.DB.prepare('SELECT * FROM analysis_results ORDER BY analyzed_at DESC LIMIT 1').all()
        ]);
        
        const feedback = feedbackResult.results;
        const analysis = analysisResult.results[0];
        
        // Calculate trends
        const now = Date.now();
        const sevenDays = now - 7 * 86400000;
        const fourteenDays = now - 14 * 86400000;
        
        const thisWeek = feedback.filter((f: any) => new Date(f.created_at).getTime() > sevenDays);
        const lastWeek = feedback.filter((f: any) => {
          const t = new Date(f.created_at).getTime();
          return t > fourteenDays && t <= sevenDays;
        });
        
        const calcStats = (items: any[]) => ({
          positive: items.filter(f => f.sentiment === 'POSITIVE').length,
          negative: items.filter(f => f.sentiment === 'NEGATIVE').length,
          neutral: items.filter(f => f.sentiment === 'NEUTRAL').length,
          total: items.length
        });
        
        const thisWeekStats = calcStats(thisWeek);
        const lastWeekStats = calcStats(lastWeek);
        
        const negChange = lastWeekStats.total > 0 
          ? ((thisWeekStats.negative - lastWeekStats.negative) / lastWeekStats.negative * 100)
          : 0;
        
        const trends = {
          thisWeek: thisWeekStats,
          lastWeek: lastWeekStats,
          negativeChange: Math.round(negChange),
          trend: negChange > 20 ? 'worsening' : negChange < -20 ? 'improving' : 'stable'
        };
        
        // Add labels to feedback
        const feedbackLabeled = feedback.map((f: any) => ({
          ...f,
          priorityLabel: f.priority >= 70 ? 'High' : f.priority >= 40 ? 'Medium' : 'Low'
        }));
        
        return json({
          feedback: feedbackLabeled,
          analysis,
          trends,
          highPriority: feedbackLabeled.filter((f: any) => f.priority >= 70),
          stats: {
            total: feedback.length,
            highPriority: feedbackLabeled.filter((f: any) => f.priority >= 70).length,
            thisWeek: thisWeek.length
          }
        });
      }

      // Find similar feedback
      if (url.pathname === '/api/similar' && request.method === 'POST') {
        const { feedbackId } = await request.json();
        const target = await env.DB.prepare('SELECT * FROM feedback WHERE id = ?').bind(feedbackId).first();
        
        if (!target) return json({ similar: [] });
        
        const { results } = await env.DB.prepare('SELECT * FROM feedback WHERE id != ?').bind(feedbackId).all();
        
        const similar = results
          .map((f: any) => ({ ...f, similarity: cosineSimilarity(target.content, f.content) }))
          .filter((s: any) => s.similarity > 0.3)
          .sort((a: any, b: any) => b.similarity - a.similarity)
          .slice(0, 3);
        
        return json({ similar, count: similar.length });
      }

      // Serve HTML
      if (url.pathname === '/' || url.pathname === '/index.html') {
        return new Response(getHTML(), { headers: { 'Content-Type': 'text/html' } });
      }

      return new Response('Not Found', { status: 404 });
    } catch (error: any) {
      console.error('Error:', error);
      return json({ error: error.message, stack: error.stack });
    }
  },
};



function getHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FeedFlow - AI Analytics</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      max-width: 1400px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      padding: 40px;
    }
    h1 {
      color: #2d3748;
      font-size: 36px;
      margin-bottom: 8px;
    }
    .subtitle {
      color: #718096;
      font-size: 16px;
      margin-bottom: 30px;
    }
    .actions {
      display: flex;
      gap: 12px;
      margin-bottom: 30px;
      flex-wrap: wrap;
    }
    button {
      background: #667eea;
      color: white;
      border: none;
      padding: 14px 28px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 15px;
      font-weight: 600;
      transition: all 0.3s;
      box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);
    }
    button:hover {
      background: #5568d3;
      transform: translateY(-2px);
    }
    button:disabled {
      background: #cbd5e0;
      cursor: not-allowed;
      transform: none;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 24px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .stat-label {
      font-size: 13px;
      opacity: 0.9;
      margin-bottom: 8px;
      text-transform: uppercase;
    }
    .stat-value {
      font-size: 38px;
      font-weight: bold;
    }
    .stat-change {
      font-size: 13px;
      opacity: 0.9;
      margin-top: 4px;
    }
    .priority-alert {
      background: #fff5f5;
      border-left: 4px solid #fc8181;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .priority-alert h3 {
      color: #742a2a;
      font-size: 16px;
      margin-bottom: 12px;
    }
    .alert-item {
      background: white;
      padding: 12px;
      margin-bottom: 8px;
      border-radius: 6px;
      font-size: 14px;
    }
    .trends {
      background: #f7fafc;
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 30px;
    }
    .trends h2 {
      color: #2d3748;
      font-size: 20px;
      margin-bottom: 20px;
    }
    .trend-badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 600;
      margin-left: 10px;
    }
    .trend-worsening { background: #fed7d7; color: #742a2a; }
    .trend-improving { background: #c6f6d5; color: #22543d; }
    .trend-stable { background: #e6fffa; color: #234e52; }
    .chart-container {
      position: relative;
      height: 250px;
      margin-top: 20px;
    }
    .feedback-list {
      background: #f7fafc;
      border-radius: 12px;
      padding: 20px;
    }
    .feedback-item {
      background: white;
      padding: 20px;
      margin-bottom: 12px;
      border-radius: 10px;
      border-left: 5px solid #667eea;
      transition: all 0.2s;
    }
    .feedback-item:hover {
      transform: translateX(4px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }
    .feedback-item.high { border-left-color: #dc2626; background: #fffbfb; }
    .feedback-item.medium { border-left-color: #f59e0b; }
    .feedback-item.low { border-left-color: #10b981; }
    .feedback-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 12px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .feedback-meta {
      font-size: 13px;
      color: #718096;
    }
    .feedback-content {
      color: #2d3748;
      line-height: 1.6;
      margin-bottom: 12px;
    }
    .similar {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
    }
    .similar-header {
      font-size: 12px;
      color: #718096;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .similar-item {
      font-size: 13px;
      padding: 8px;
      background: #f7fafc;
      border-radius: 4px;
      margin-bottom: 6px;
      border-left: 3px solid #cbd5e0;
    }
    .badge {
      display: inline-block;
      padding: 5px 12px;
      border-radius: 14px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      margin-right: 6px;
    }
    .badge-positive { background: #c6f6d5; color: #22543d; }
    .badge-negative { background: #fed7d7; color: #742a2a; }
    .badge-neutral { background: #e6fffa; color: #234e52; }
    .badge-high { background: #fee; color: #c00; }
    .badge-medium { background: #fef3c7; color: #92400e; }
    .badge-low { background: #d1fae5; color: #065f46; }
    .badge-category { background: #e0e7ff; color: #3730a3; }
    .loading {
      text-align: center;
      padding: 60px;
      color: #718096;
      font-size: 16px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎯 FeedFlow</h1>
    <p class="subtitle">AI-Powered Customer Feedback Analytics</p>
    
    <div class="actions">
      <button onclick="init()" id="initBtn">📥 Initialize Data</button>
      <button onclick="analyze()" id="analyzeBtn">🤖 Run AI Analysis</button>
      <button onclick="load()" id="loadBtn">🔄 Refresh</button>
    </div>
    
    <div id="stats" class="stats-grid"></div>
    <div id="alerts"></div>
    <div id="trends" style="display:none;" class="trends"></div>
    <div id="feedback" class="feedback-list"><div class="loading">Click "Initialize Data" to start</div></div>
  </div>

  <script>
    let data = null;
    let chart = null;

    async function init() {
      const btn = document.getElementById('initBtn');
      btn.disabled = true;
      document.getElementById('feedback').innerHTML = '<div class="loading">Initializing...</div>';
      
      try {
        const res = await fetch('/api/init', { method: 'POST' });
        const result = await res.json();
        alert(\`✅ Loaded \${result.count} feedback items!\`);
      } catch (e) {
        alert('❌ Error: ' + e.message);
      }
      btn.disabled = false;
    }

    async function analyze() {
      const btn = document.getElementById('analyzeBtn');
      btn.disabled = true;
      document.getElementById('feedback').innerHTML = '<div class="loading">Running AI analysis...</div>';
      
      try {
        const res = await fetch('/api/analyze', { method: 'POST' });
        const result = await res.json();
        alert(\`✅ Analyzed \${result.analyzed} items!\`);
        await load();
      } catch (e) {
        alert('❌ Error: ' + e.message);
      }
      btn.disabled = false;
    }

    async function load() {
      document.getElementById('feedback').innerHTML = '<div class="loading">Loading...</div>';
      
      try {
        const res = await fetch('/api/dashboard');
        data = await res.json();
        render();
      } catch (e) {
        document.getElementById('feedback').innerHTML = \`<div class="loading">❌ \${e.message}</div>\`;
      }
    }

    function render() {
      // Stats
      if (data.analysis) {
        const a = data.analysis;
        document.getElementById('stats').innerHTML = \`
          <div class="stat-card">
            <div class="stat-label">Total Feedback</div>
            <div class="stat-value">\${a.total_feedback}</div>
            <div class="stat-change">\${data.stats.thisWeek} this week</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">🔴 High Priority</div>
            <div class="stat-value">\${a.high_priority_count}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">😊 Positive</div>
            <div class="stat-value">\${a.positive_count}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">😞 Negative</div>
            <div class="stat-value">\${a.negative_count}</div>
          </div>
        \`;
      }

      // Alerts
      if (data.highPriority && data.highPriority.length > 0) {
        const grouped = {};
        data.highPriority.forEach(f => {
          const cat = f.category || 'General';
          grouped[cat] = (grouped[cat] || 0) + 1;
        });
        
        const items = Object.entries(grouped).map(([cat, count]) => 
          \`<div class="alert-item"><strong>\${cat}:</strong> \${count} issue\${count > 1 ? 's' : ''}</div>\`
        ).join('');
        
        document.getElementById('alerts').innerHTML = \`
          <div class="priority-alert">
            <h3>🚨 \${data.highPriority.length} High-Priority Issue\${data.highPriority.length > 1 ? 's' : ''}</h3>
            \${items}
          </div>
        \`;
      }

      // Trends
      if (data.trends) {
        const t = data.trends;
        document.getElementById('trends').style.display = 'block';
        
        let badge = '';
        if (t.trend === 'worsening') badge = \`<span class="trend-badge trend-worsening">📉 Negative up \${Math.abs(t.negativeChange)}%</span>\`;
        else if (t.trend === 'improving') badge = \`<span class="trend-badge trend-improving">📈 Improving</span>\`;
        else badge = \`<span class="trend-badge trend-stable">➡️ Stable</span>\`;
        
        document.getElementById('trends').innerHTML = \`
          <h2>Trends (Last 7 Days) \${badge}</h2>
          <div class="chart-container"><canvas id="chart"></canvas></div>
        \`;
        
        const ctx = document.getElementById('chart').getContext('2d');
        if (chart) chart.destroy();
        
        chart = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: ['Last Week', 'This Week'],
            datasets: [
              { label: 'Positive', data: [t.lastWeek.positive, t.thisWeek.positive], backgroundColor: 'rgba(34, 197, 94, 0.7)' },
              { label: 'Neutral', data: [t.lastWeek.neutral, t.thisWeek.neutral], backgroundColor: 'rgba(20, 184, 166, 0.7)' },
              { label: 'Negative', data: [t.lastWeek.negative, t.thisWeek.negative], backgroundColor: 'rgba(239, 68, 68, 0.7)' }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true } }
          }
        });
      }

      // Feedback
      renderFeedback();
    }

    async function renderFeedback() {
      const items = await Promise.all(data.feedback.map(async f => {
        let similar = '';
        try {
          const res = await fetch('/api/similar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ feedbackId: f.id })
          });
          const s = await res.json();
          
          if (s.count > 0) {
            similar = \`
              <div class="similar">
                <div class="similar-header">🔗 \${s.count} Similar Item\${s.count > 1 ? 's' : ''}</div>
                \${s.similar.map(x => \`<div class="similar-item"><strong>\${x.source}:</strong> \${x.content.substring(0, 80)}...</div>\`).join('')}
              </div>
            \`;
          }
        } catch (e) {}
        
        return \`
          <div class="feedback-item \${f.priorityLabel.toLowerCase()}">
            <div class="feedback-header">
              <div class="feedback-meta">
                <strong>\${f.source}</strong> • \${f.author}<br>
                <small>\${new Date(f.created_at).toLocaleDateString()}</small>
              </div>
              <div>
                <span class="badge badge-\${f.sentiment.toLowerCase()}">\${f.sentiment}</span>
                <span class="badge badge-\${f.priorityLabel.toLowerCase()}">\${f.priorityLabel} (\${f.priority})</span>
                \${f.category ? \`<span class="badge badge-category">\${f.category}</span>\` : ''}
              </div>
            </div>
            <div class="feedback-content">\${f.content}</div>
            \${similar}
          </div>
        \`;
      }));
      
      document.getElementById('feedback').innerHTML = items.join('');
    }

    load();
  </script>
</body>
</html>`;
}