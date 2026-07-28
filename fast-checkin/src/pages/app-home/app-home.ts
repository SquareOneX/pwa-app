import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { styles } from './app-home.styles';

interface CheckinItem {
  id: string;
  name: string;
  expectedReturnDate: string;  // ISO timestamp (Soll-Rückgabe)
  scannedOutAt: string | null; // ISO timestamp (Wurde abgeholt)
  scannedInAt: string | null;  // ISO timestamp (Wurde zurückgebracht)
}

type CheckinStatus = 'ready' | 'complete' | 'error' | 'returned';

@customElement('app-home')
export class AppHome extends LitElement {
  // Disable Shadow DOM so html5-qrcode can find the #reader element
  createRenderRoot() {
    return this;
  }

  static styles = [styles];

  @state() filter: 'all' | 'complete' | 'ready' | 'error' | 'returned' = 'all';
  @state() showManualEntry: boolean = false;
  @state() manualIdInput: string = '';
  @state() selectedItemId: string | null = null;
  // Calculate timestamps for mock data
  private tomorrow = new Date(Date.now() + 86400000).toISOString();
  private yesterday = new Date(Date.now() - 86400000).toISOString();
  private now = new Date().toISOString();

  @state() items: CheckinItem[] = [];

  constructor() {
    super();
    this.items = [
      // Bereit (Nicht abgeholt)
      { id: '5299', name: 'City eBike mit Bosch Mittelmotor', expectedReturnDate: this.tomorrow, scannedOutAt: null, scannedInAt: null },
      // Ausgeliehen (Abgeholt, Rückgabe in Zukunft)
      { id: '5300', name: 'City eBike mit Bosch Mittelmotor', expectedReturnDate: this.tomorrow, scannedOutAt: this.yesterday, scannedInAt: null },
      // Fehlt (Abgeholt, Rückgabe in Vergangenheit)
      { id: '5312', name: 'Basic Cityrad 28 Zoll - nur online -', expectedReturnDate: this.yesterday, scannedOutAt: this.yesterday, scannedInAt: null },
      // Zurückgegeben (Abgeholt und Zurückgebracht)
      { id: '5318', name: 'Flair City E-Bike', expectedReturnDate: this.tomorrow, scannedOutAt: this.yesterday, scannedInAt: this.now },

      { id: '5304', name: 'City eBike mit Bosch Mittelmotor', expectedReturnDate: this.tomorrow, scannedOutAt: null, scannedInAt: null },
      { id: '5315', name: 'City eBike mit Bosch Mittelmotor', expectedReturnDate: this.tomorrow, scannedOutAt: null, scannedInAt: null },
      { id: '5319', name: 'Flair City E-Bike x2', expectedReturnDate: this.yesterday, scannedOutAt: this.yesterday, scannedInAt: null },
      { id: '5322', name: 'Komfort Cityrad 28 Zoll', expectedReturnDate: this.tomorrow, scannedOutAt: this.yesterday, scannedInAt: this.now },
      { id: '4816', name: 'Reiserad Trekking Premium - Unisex', expectedReturnDate: this.tomorrow, scannedOutAt: null, scannedInAt: null },
    ];
  }

  getItemStatus(item: CheckinItem): CheckinStatus {
    if (item.scannedInAt !== null) {
      return 'returned'; // Wurde zurückgebracht
    }
    if (item.scannedOutAt === null) {
      return 'ready'; // Wurde noch nicht abgeholt
    }

    // Wurde abgeholt, aber noch nicht zurückgebracht -> Zeit prüfen
    const expected = new Date(item.expectedReturnDate).getTime();
    if (Date.now() > expected) {
      return 'error'; // Überfällig
    }
    return 'complete'; // Ausgeliehen und im Zeitplan
  }

  firstUpdated() {
    // Wait for the next tick to ensure the DOM is fully rendered
    setTimeout(() => {
      this.initScanner();
    }, 100);
  }

  initScanner() {
    // Try to find the element both in global DOM and locally
    const readerElement = document.getElementById('reader') || this.querySelector('#reader');

    if (!readerElement) {
      console.error("Scanner container #reader not found in DOM");
      return;
    }

    // Ensure it has the global ID so html5-qrcode can find it
    readerElement.id = 'reader';

    try {
      console.log("Initializing scanner on", readerElement);
      const html5QrCode = new Html5Qrcode("reader");
      html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText, decodedResult) => {
          this.handleScan(decodedText);
        },
        (errorMessage) => {
          // ignore
        }
      ).catch(err => {
        console.error("Camera start failed, maybe no camera?", err);
        readerElement.innerHTML = `
          <div style="padding:20px;text-align:center;background:#fff3f3;border:1px solid red;border-radius:8px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center;">
            <p style="color:red;margin-top:0;">Kamera nicht gefunden oder blockiert.</p>
            <p style="margin-bottom:10px;">Bitte ID manuell eingeben:</p>
            <input type="text" id="manual-id-input" placeholder="ID eingeben (z.B. 1001)" style="padding:8px;width:80%;margin-bottom:10px;">
            <button id="manual-id-btn" style="padding:8px 16px;background:#ffcc00;color:#656777;font-weight:bold;border:none;border-radius:4px;cursor:pointer;">Einchecken</button>
          </div>
        `;

        setTimeout(() => {
          const btn = document.getElementById('manual-id-btn');
          const input = document.getElementById('manual-id-input') as HTMLInputElement;
          if (btn && input) {
            btn.onclick = () => {
              if (input.value) {
                this.handleScan(input.value);
                input.value = '';
              }
            };
          }
        }, 100);
      });
    } catch (e) {
      console.error("Scanner init error:", e);
    }
  }

  handleScan(id: string) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      const currentStatus = this.getItemStatus(item);

      if (currentStatus === 'complete' || currentStatus === 'error') {
        item.scannedInAt = new Date().toISOString(); // Check-in
        alert(`Erfolgreich zurückgegeben: ${item.name}`);
      } else if (currentStatus === 'returned') {
        alert(`Bereits zurückgegeben: ${item.name}`);
      } else if (currentStatus === 'ready') {
        item.scannedOutAt = new Date().toISOString(); // Check-out
        alert(`Erfolgreich ausgeliehen: ${item.name}`);
      }

      this.items = [...this.items];
    } else {
      alert(`ID ${id} nicht gefunden.`);
    }
  }

  renderStatusIcon(status: string) {
    switch(status) {
      // "Bereit" = Warnschild (Gelb, muss noch gescannt werden)
      case 'ready': return html`<span class="status ready">⚠️</span>`;
      // "Ausgeliehen" = Haken (Grün, Rückgabe in Zukunft)
      case 'complete': return html`<span class="status complete">✔️</span>`;
      // "Fehlt" = Fehler (Rot, Rückgabe in Vergangenheit)
      case 'error': return html`<span class="status error">❌</span>`;
      // "Zurückgegeben" = Grau (abgeschlossen)
      case 'returned': return html`<span class="status returned">🏁</span>`;
      default: return html``;
    }
  }

  toggleManualEntry() {
    this.showManualEntry = !this.showManualEntry;
    if (!this.showManualEntry) {
      // Re-init scanner if returning to scanner view
      setTimeout(() => this.initScanner(), 100);
    }
  }

  handleManualSubmit() {
    if (this.manualIdInput) {
      this.handleScan(this.manualIdInput);
      this.manualIdInput = '';
    }
  }

  render() {
    const selectedItem = this.selectedItemId ? this.items.find(i => i.id === this.selectedItemId) : null;

    // Filter out the selected item so it doesn't show in the main list
    let filteredItems = this.items.filter(i => i.id !== this.selectedItemId);

    // Apply status filter
    if (this.filter !== 'all') {
      filteredItems = filteredItems.filter(i => this.getItemStatus(i) === this.filter);
    }

    // Priority: 1. ready (Gelb), 2. error (Rot), 3. complete (Grün), 4. returned (Grau)
    const priority = {
      'ready': 1,
      'error': 2,
      'complete': 3,
      'returned': 4
    };

    filteredItems = filteredItems.sort((a, b) => {
      const pA = priority[this.getItemStatus(a)];
      const pB = priority[this.getItemStatus(b)];
      return pA - pB;
    });

    return html`
      <style>
        .app-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: #ffcc00;
          color: #656777;
        }

        .app-header button {
          background: none;
          border: none;
          color: #656777;
          font-weight: bold;
          font-size: 1.5rem;
          cursor: pointer;
        }

        #reader, .manual-fallback-box {
          width: 100%;
          max-width: calc(100% - 2rem);
          max-height: 25vh;
          min-height: 250px;
          aspect-ratio: 1 / 1;
          margin: 1rem auto;
          border-radius: 8px;
          overflow: hidden;
        }

        #reader video {
          object-fit: cover;
        }

        .selected-item-box {
          margin: 0 auto 1rem;
          width: calc(100% - 2rem);
          max-width: 500px;
          background: #fff;
          border: 2px solid #ffcc00;
          border-radius: 8px;
          padding: 15px;
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
          cursor: pointer;
          transition: transform 0.2s;
        }
        .selected-item-box:active {
          transform: scale(0.98);
        }

        .filters {
          display: flex;
          justify-content: space-around;
          padding: 1rem;
          background: #f1f1f1;
        }

        .filters button {
          padding: 0.5rem 1rem;
          border: 1px solid #ccc;
          background: white;
          border-radius: 4px;
          cursor: pointer;
          color: #656777;
          font-weight: bold;
        }

        .filters button.active {
          background: #ffcc00;
          color: #656777;
          border-color: #ebb100;
        }

        .status-list {
          width: 100%;
          border-collapse: collapse;
          margin-top: 1rem;
          color: #656777;
        }

        .status-list th, .status-list td {
          padding: 0.75rem;
          border-bottom: 1px solid #ccc;
          text-align: left;
        }

        .status.complete { color: green; font-weight: bold; }
        .status.ready { color: #ebb100; font-weight: bold; }
        .status.error { color: red; font-weight: bold; }
        .status.returned { color: #ccc; font-weight: bold; }

        .status-list tr {
          cursor: pointer;
        }
        .status-list tr:hover {
          background-color: #fdfdfd;
        }

        tr.is-returned {
          opacity: 0.5;
          background-color: #f9f9f9;
        }
        tr.is-returned .id-badge {
          border-color: #ccc;
          color: #999;
        }

        .id-badge {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          border: 2px solid #ffcc00;
          border-radius: 8px;
          color: #ebb100;
          font-weight: bold;
          background: transparent;
          cursor: pointer;
        }
        .id-badge:hover {
          background: #ffcc00;
          color: white;
        }
      </style>
      <header class="app-header">
        <button class="menu-btn">☰</button>
        <button class="add-btn" @click=${this.toggleManualEntry}>+</button>
      </header>

      <main>
        ${this.showManualEntry
          ? html`
            <div class="manual-fallback-box" style="padding:20px;text-align:center;background:#f9f9f9;border:1px solid #ccc;display:flex;flex-direction:column;justify-content:center;align-items:center;box-sizing:border-box;">
              <p style="margin-bottom:10px;color:#656777;font-weight:bold;">Manueller Check-In</p>
              <input type="text" .value=${this.manualIdInput} @input=${(e: any) => this.manualIdInput = e.target.value} placeholder="ID eingeben (z.B. 1001)" style="padding:8px;width:80%;margin-bottom:10px;border:1px solid #ccc;border-radius:4px;">
              <button @click=${this.handleManualSubmit} style="padding:8px 16px;background:#ffcc00;color:#656777;font-weight:bold;border:none;border-radius:4px;cursor:pointer;margin-top:10px;">Einchecken</button>
            </div>
          `
          : html`<div id="reader"></div>`
        }

        ${selectedItem ? html`
          <div class="selected-item-box" @click=${() => this.selectedItemId = null}>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <div style="color:#ebb100; font-weight:bold; margin-bottom:5px; font-size:0.9rem;">Ausgewählte Buchung (ID: ${selectedItem.id})</div>
                <div style="font-size:1.1rem; color:#656777; font-weight:bold;">${selectedItem.name}</div>
              </div>
              <div style="font-size:2rem;">
                ${this.renderStatusIcon(this.getItemStatus(selectedItem))}
              </div>
            </div>
            <div style="margin-top:10px; font-size:0.8rem; color:#999;">
              Tippen zum Schließen
            </div>
          </div>
        ` : ''}

        <div class="filters">
          <button @click=${() => this.filter = 'all'} class=${this.filter === 'all' ? 'active' : ''}>Alle</button>
          <button @click=${() => this.filter = 'ready'} class=${this.filter === 'ready' ? 'active' : ''}>Bereit</button>
          <button @click=${() => this.filter = 'complete'} class=${this.filter === 'complete' ? 'active' : ''}>Ausgeliehen</button>
          <button @click=${() => this.filter = 'error'} class=${this.filter === 'error' ? 'active' : ''}>Fehlt</button>
          <button @click=${() => this.filter = 'returned'} class=${this.filter === 'returned' ? 'active' : ''}>Zurückgegeben</button>
        </div>

        <div style="font-size:0.8rem;color:#656777;padding:0 1rem 1rem;background:#f1f1f1;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;border-bottom:1px solid #ccc;">
          <div><span style="color:#ebb100;font-weight:bold;">⚠️</span> = Bereit zur Herausgabe (muss gescannt werden)</div>
          <div><span style="color:green;font-weight:bold;">✔️</span> = Ausgeliehen (Rückgabezeit in Zukunft)</div>
          <div><span style="color:red;font-weight:bold;">❌</span> = Überfällig (Rückgabezeit in Vergangenheit)</div>
          <div><span style="color:#ccc;font-weight:bold;">🏁</span> = Erfolgreich zurückgegeben</div>
        </div>

        <table class="status-list">
          <thead>
            <tr>
              <th>ID</th>
              <th>Gemietete Artikel</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredItems.map(item => {
              const status = this.getItemStatus(item);
              return html`
              <tr class=${status === 'returned' ? 'is-returned' : ''} @click=${() => this.selectedItemId = item.id}>
                <td><button class="id-badge" @click=${(e: Event) => { e.stopPropagation(); this.selectedItemId = item.id; }}>${item.id}</button></td>
                <td>${item.name}</td>
                <td>${this.renderStatusIcon(status)}</td>
              </tr>
            `})}
          </tbody>
        </table>
      </main>
    `;
  }
}
