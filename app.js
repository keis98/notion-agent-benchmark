// Notion Clone App - Main Application
class NotionClone {
    constructor() {
        this.blocks = [];
        this.pages = {};
        this.currentPageId = 'default';
        this.darkMode = localStorage.getItem('darkMode') === 'true';
        this.slashMenuActive = false;
        this.slashMenuPosition = null;
        this.currentBlockId = null;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadFromStorage();
        this.applyTheme();
        this.render();
    }

    setupEventListeners() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // New page button
        document.getElementById('newPageBtn').addEventListener('click', () => this.createNewPage());

        // Document title
        document.getElementById('documentTitle').addEventListener('change', (e) => {
            this.pages[this.currentPageId].title = e.target.value;
            this.saveToStorage();
        });

        // Add block button
        document.getElementById('addBlockBtn').addEventListener('click', () => this.addBlock());

        // Slash menu items
        document.querySelectorAll('.slash-menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const command = item.dataset.command;
                this.executeSlashCommand(command);
            });
        });

        // Close slash menu on escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeSlashMenu();
            }
        });

        // Blocks container for delegation
        document.getElementById('blocksContainer').addEventListener('keydown', (e) => this.handleBlockKeydown(e));
        document.getElementById('blocksContainer').addEventListener('input', (e) => this.handleBlockInput(e));
        document.getElementById('blocksContainer').addEventListener('dragstart', (e) => this.handleDragStart(e));
        document.getElementById('blocksContainer').addEventListener('dragover', (e) => this.handleDragOver(e));
        document.getElementById('blocksContainer').addEventListener('drop', (e) => this.handleDrop(e));
        document.getElementById('blocksContainer').addEventListener('dragend', (e) => this.handleDragEnd(e));
    }

    // Theme Management
    toggleTheme() {
        this.darkMode = !this.darkMode;
        localStorage.setItem('darkMode', this.darkMode);
        this.applyTheme();
    }

    applyTheme() {
        if (this.darkMode) {
            document.documentElement.classList.add('dark-mode');
            document.getElementById('themeToggle').querySelector('.theme-icon').textContent = '☀️';
        } else {
            document.documentElement.classList.remove('dark-mode');
            document.getElementById('themeToggle').querySelector('.theme-icon').textContent = '🌙';
        }
    }

    // Page Management
    createNewPage() {
        const pageId = 'page_' + Date.now();
        this.pages[pageId] = {
            id: pageId,
            title: 'Untitled',
            blocks: []
        };
        this.currentPageId = pageId;
        this.blocks = [];
        this.saveToStorage();
        this.render();
        this.updatePageList();
    }

    loadPage(pageId) {
        if (this.pages[pageId]) {
            this.currentPageId = pageId;
            this.blocks = [...(this.pages[pageId].blocks || [])];
            document.getElementById('documentTitle').value = this.pages[pageId].title;
            this.render();
            this.updatePageList();
        }
    }

    updatePageList() {
        const pageList = document.querySelector('.page-list');
        pageList.innerHTML = '';
        
        Object.keys(this.pages).forEach(pageId => {
            const page = this.pages[pageId];
            const pageItem = document.createElement('div');
            pageItem.className = `page-item ${pageId === this.currentPageId ? 'active' : ''}`;
            pageItem.innerHTML = `
                <span class="page-icon">📝</span>
                <span class="page-name">${page.title || 'Untitled'}</span>
            `;
            pageItem.addEventListener('click', () => this.loadPage(pageId));
            pageList.appendChild(pageItem);
        });
    }

    // Block Management
    addBlock(type = 'text', afterId = null) {
        const blockId = 'block_' + Date.now();
        const block = {
            id: blockId,
            type: type,
            content: '',
            data: {}
        };

        if (afterId) {
            const index = this.blocks.findIndex(b => b.id === afterId);
            if (index !== -1) {
                this.blocks.splice(index + 1, 0, block);
            } else {
                this.blocks.push(block);
            }
        } else {
            this.blocks.push(block);
        }

        this.saveToStorage();
        this.render();
        
        // Focus the new block
        setTimeout(() => {
            const blockElement = document.querySelector(`[data-block-id="${blockId}"]`);
            if (blockElement) {
                const input = blockElement.querySelector('textarea, input, .table-cell-input');
                if (input) input.focus();
            }
        }, 0);

        return blockId;
    }

    deleteBlock(blockId) {
        this.blocks = this.blocks.filter(b => b.id !== blockId);
        this.saveToStorage();
        this.render();
    }

    updateBlock(blockId, content, data = {}) {
        const block = this.blocks.find(b => b.id === blockId);
        if (block) {
            block.content = content;
            block.data = { ...block.data, ...data };
            this.saveToStorage();
        }
    }

    // Slash Commands
    openSlashMenu(blockId) {
        this.currentBlockId = blockId;
        const blockElement = document.querySelector(`[data-block-id="${blockId}"]`);
        if (!blockElement) return;

        const slashMenu = document.getElementById('slashMenu');
        const textarea = blockElement.querySelector('textarea');
        
        if (textarea) {
            const rect = textarea.getBoundingClientRect();
            slashMenu.style.left = rect.left + 'px';
            slashMenu.style.top = (rect.bottom + 5) + 'px';
            slashMenu.classList.remove('hidden');
            this.slashMenuActive = true;
        }
    }

    closeSlashMenu() {
        document.getElementById('slashMenu').classList.add('hidden');
        this.slashMenuActive = false;
        this.currentBlockId = null;
    }

    executeSlashCommand(command) {
        if (!this.currentBlockId) return;

        const block = this.blocks.find(b => b.id === this.currentBlockId);
        if (!block) return;

        // Convert command format to internal format
        const commandMap = {
            'bulletList': 'bullet-list',
            'numberedList': 'numbered-list',
            'todoList': 'todo-list'
        };

        const blockType = commandMap[command] || command;

        // Update current block type
        block.type = blockType;
        block.content = '';
        block.data = {};

        if (blockType === 'table') {
            block.data = {
                rows: 3,
                cols: 3,
                cells: this.initTableCells(3, 3)
            };
        }

        this.saveToStorage();
        this.render();
        this.closeSlashMenu();

        setTimeout(() => {
            const blockElement = document.querySelector(`[data-block-id="${this.currentBlockId}"]`);
            if (blockElement) {
                const input = blockElement.querySelector('textarea, input, .table-cell-input');
                if (input) input.focus();
            }
        }, 0);
    }

    // Event Handlers
    handleBlockKeydown(e) {
        const blockElement = e.target.closest('[data-block-id]');
        if (!blockElement) return;

        const blockId = blockElement.dataset.blockId;
        const block = this.blocks.find(b => b.id === blockId);

        // Slash command trigger
        if (e.key === '/' && e.target.value === '') {
            e.preventDefault();
            this.openSlashMenu(blockId);
            return;
        }

        // Enter key handling
        if (e.key === 'Enter' && !e.shiftKey) {
            if (block.type === 'todo-list') return; // Allow newline in todo
            
            e.preventDefault();
            this.addBlock('text', blockId);
            return;
        }

        // Backspace on empty block
        if (e.key === 'Backspace' && e.target.value === '' && this.blocks.length > 1) {
            const index = this.blocks.findIndex(b => b.id === blockId);
            if (index > 0) {
                e.preventDefault();
                const prevBlock = this.blocks[index - 1];
                this.deleteBlock(blockId);
                
                setTimeout(() => {
                    const prevElement = document.querySelector(`[data-block-id="${prevBlock.id}"]`);
                    if (prevElement) {
                        const input = prevElement.querySelector('textarea, input');
                        if (input) input.focus();
                    }
                }, 0);
            }
        }
    }

    handleBlockInput(e) {
        const blockElement = e.target.closest('[data-block-id]');
        if (!blockElement) return;

        const blockId = blockElement.dataset.blockId;
        const block = this.blocks.find(b => b.id === blockId);

        if (block) {
            block.content = e.target.value;
            
            // Close slash menu if content is not empty
            if (e.target.value !== '/') {
                this.closeSlashMenu();
            }

            this.saveToStorage();
        }
    }

    handleDragStart(e) {
        const blockElement = e.target.closest('[data-block-id]');
        if (!blockElement || !e.target.closest('.block-drag-handle')) return;

        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('blockId', blockElement.dataset.blockId);
        blockElement.classList.add('dragging');
    }

    handleDragOver(e) {
        if (e.dataTransfer.types.includes('blockId')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            
            const blockElement = e.target.closest('[data-block-id]');
            if (blockElement) {
                blockElement.classList.add('drag-over');
            }
        }
    }

    handleDrop(e) {
        e.preventDefault();
        const blockId = e.dataTransfer.getData('blockId');
        const targetElement = e.target.closest('[data-block-id]');

        if (targetElement && targetElement.dataset.blockId !== blockId) {
            const sourceIndex = this.blocks.findIndex(b => b.id === blockId);
            const targetIndex = this.blocks.findIndex(b => b.id === targetElement.dataset.blockId);

            if (sourceIndex !== -1 && targetIndex !== -1) {
                const [movedBlock] = this.blocks.splice(sourceIndex, 1);
                this.blocks.splice(targetIndex, 0, movedBlock);
                this.saveToStorage();
                this.render();
            }
        }
    }

    handleDragEnd(e) {
        document.querySelectorAll('[data-block-id]').forEach(el => {
            el.classList.remove('dragging', 'drag-over');
        });
    }

    // Table Management
    initTableCells(rows, cols) {
        const cells = {};
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                cells[`${r}-${c}`] = r === 0 ? `Header ${c + 1}` : '';
            }
        }
        return cells;
    }

    createTableHTML(blockId, block) {
        const { rows = 3, cols = 3, cells = {} } = block.data;
        let html = '<table class="block-table">';

        for (let r = 0; r < rows; r++) {
            html += '<tr>';
            for (let c = 0; c < cols; c++) {
                const cellKey = `${r}-${c}`;
                const cellContent = cells[cellKey] || '';
                const cellType = r === 0 ? 'th' : 'td';
                html += `
                    <${cellType}>
                        <input type="text" 
                            class="table-cell-input" 
                            value="${cellContent.replace(/"/g, '&quot;')}"
                            data-cell-key="${cellKey}"
                            data-block-id="${blockId}">
                    </${cellType}>
                `;
            }
            html += '</tr>';
        }

        html += '</table>';
        return html;
    }

    // Rendering
    render() {
        const container = document.getElementById('blocksContainer');
        container.innerHTML = '';

        if (this.blocks.length === 0) {
            this.blocks.push({
                id: 'block_' + Date.now(),
                type: 'text',
                content: '',
                data: {}
            });
        }

        this.blocks.forEach((block, index) => {
            const blockEl = document.createElement('div');
            blockEl.className = 'block';
            blockEl.dataset.blockId = block.id;
            blockEl.draggable = true;

            let contentHTML = '';

            // Handle different block types
            switch (block.type) {
                case 'heading1':
                    contentHTML = `<textarea class="block-heading1" placeholder="Heading 1">${block.content}</textarea>`;
                    break;
                case 'heading2':
                    contentHTML = `<textarea class="block-heading2" placeholder="Heading 2">${block.content}</textarea>`;
                    break;
                case 'heading3':
                    contentHTML = `<textarea class="block-heading3" placeholder="Heading 3">${block.content}</textarea>`;
                    break;
                case 'bullet-list':
                    contentHTML = `<textarea class="block-bullet-list" placeholder="List item">${block.content}</textarea>`;
                    break;
                case 'numbered-list':
                    contentHTML = `<textarea class="block-numbered-list" placeholder="Numbered item" style="padding-left: 1.5rem;">${block.content}</textarea>`;
                    break;
                case 'todo-list':
                    contentHTML = `
                        <div class="block-todo-list">
                            <input type="checkbox" class="block-todo-checkbox" ${block.data.completed ? 'checked' : ''}>
                            <textarea class="block-todo-text ${block.data.completed ? 'completed' : ''}" placeholder="To-do item">${block.content}</textarea>
                        </div>
                    `;
                    break;
                case 'quote':
                    contentHTML = `<textarea class="block-quote" placeholder="Quote">${block.content}</textarea>`;
                    break;
                case 'code':
                    contentHTML = `
                        <div>
                            <select class="block-code-lang" data-block-id="${block.id}">
                                <option value="javascript">JavaScript</option>
                                <option value="python">Python</option>
                                <option value="html">HTML</option>
                                <option value="css">CSS</option>
                                <option value="sql">SQL</option>
                                <option value="bash">Bash</option>
                            </select>
                            <textarea class="block-code" placeholder="Code">${block.content}</textarea>
                        </div>
                    `;
                    break;
                case 'divider':
                    contentHTML = `<div class="block-divider"></div>`;
                    break;
                case 'table':
                    contentHTML = `<div class="block-table-wrapper">${this.createTableHTML(block.id, block)}</div>`;
                    break;
                default:
                    contentHTML = `<textarea class="block-text" placeholder="Type '/' for commands...">${block.content}</textarea>`;
            }

            blockEl.innerHTML = `
                <div class="block-drag-handle">⋮</div>
                <div class="block-content">${contentHTML}</div>
                <div class="block-actions">
                    <button class="block-action-btn" title="Delete" onclick="app.deleteBlock('${block.id}')">🗑️</button>
                </div>
            `;

            container.appendChild(blockEl);
        });

        // Re-attach event listeners for table inputs
        document.querySelectorAll('.table-cell-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const blockId = input.dataset.blockId;
                const cellKey = input.dataset.cellKey;
                const block = this.blocks.find(b => b.id === blockId);
                if (block) {
                    block.data.cells[cellKey] = e.target.value;
                    this.saveToStorage();
                }
            });
        });

        // Re-attach todo checkbox listeners
        document.querySelectorAll('.block-todo-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const blockElement = e.target.closest('[data-block-id]');
                if (blockElement) {
                    const blockId = blockElement.dataset.blockId;
                    const block = this.blocks.find(b => b.id === blockId);
                    if (block) {
                        block.data.completed = checkbox.checked;
                        const textArea = blockElement.querySelector('.block-todo-text');
                        if (checkbox.checked) {
                            textArea.classList.add('completed');
                        } else {
                            textArea.classList.remove('completed');
                        }
                        this.saveToStorage();
                    }
                }
            });
        });
    }

    // Storage Management
    saveToStorage() {
        this.pages[this.currentPageId] = {
            id: this.currentPageId,
            title: document.getElementById('documentTitle').value,
            blocks: this.blocks
        };
        
        localStorage.setItem('notionCloneData', JSON.stringify(this.pages));
    }

    loadFromStorage() {
        const data = localStorage.getItem('notionCloneData');
        if (data) {
            this.pages = JSON.parse(data);
            if (this.pages[this.currentPageId]) {
                this.blocks = [...this.pages[this.currentPageId].blocks];
                document.getElementById('documentTitle').value = this.pages[this.currentPageId].title;
            }
        } else {
            this.pages = {
                default: {
                    id: 'default',
                    title: 'Untitled',
                    blocks: []
                }
            };
        }
        this.updatePageList();
    }
}

// Initialize the app
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new NotionClone();
});
