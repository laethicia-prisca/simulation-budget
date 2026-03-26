// Classe principale de l'application
class BudgetApp {
    constructor() {
        this.transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        this.currentDeleteId = null;
        
        // Initialisation des éléments du DOM
        this.form = document.getElementById('transaction-form');
        this.transactionsList = document.getElementById('transactions-list');
        this.totalIncomeEl = document.getElementById('total-income');
        this.totalExpenseEl = document.getElementById('total-expense');
        this.balanceEl = document.getElementById('balance');
        this.searchInput = document.getElementById('search');
        this.deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
        this.chart = this.initializeChart();
        
        // Événements
        this.form.addEventListener('submit', this.handleAddTransaction.bind(this));
        this.searchInput.addEventListener('input', this.filterTransactions.bind(this));
        document.getElementById('confirm-delete').addEventListener('click', this.confirmDelete.bind(this));
        
        // Initialisation
        this.updateUI();
    }
    
    // Initialisation du graphique avec Chart.js
    initializeChart() {
        const ctx = document.getElementById('chart').getContext('2d');
        return new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', 
                        '#9966FF', '#FF9F40', '#8AC24A', '#FF5252',
                        '#00BFA5', '#FFAB00', '#7E57C2', '#5C6BC0'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            font: {
                                size: 12
                            }
                        }
                    }
                },
                cutout: '65%'
            }
        });
    }
    
    // Gestion de l'ajout d'une transaction
    handleAddTransaction(e) {
        e.preventDefault();
        
        const description = document.getElementById('description').value.trim();
        const amount = parseFloat(document.getElementById('amount').value);
        const type = document.getElementById('type').value;
        const category = document.getElementById('category').value.trim();
        
        if (!description || isNaN(amount) || !category) return;
        
        const transaction = {
            id: Date.now().toString(),
            description,
            amount: type === 'income' ? amount : -amount,
            type,
            category,
            date: new Date().toISOString()
        };
        
        this.transactions.unshift(transaction);
        this.saveTransactions();
        this.updateUI();
        this.form.reset();
    }
    
    // Filtrage des transactions
    filterTransactions() {
        const searchTerm = this.searchInput.value.toLowerCase();
        const filtered = this.transactions.filter(transaction => 
            transaction.description.toLowerCase().includes(searchTerm) ||
            transaction.category.toLowerCase().includes(searchTerm)
        );
        this.displayTransactions(filtered);
    }
    
    // Affichage des transactions
    displayTransactions(transactions = this.transactions) {
        this.transactionsList.innerHTML = '';
        
        if (transactions.length === 0) {
            this.transactionsList.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-4">
                        Aucune transaction trouvée
                    </td>
                </tr>
            `;
            return;
        }
        
        transactions.forEach(transaction => {
            const row = document.createElement('tr');
            row.className = 'transaction-item';
            row.innerHTML = `
                <td>${transaction.description}</td>
                <td class="${transaction.amount > 0 ? 'positive' : 'negative'}">
                    ${transaction.amount > 0 ? '+' : ''}${transaction.amount.toFixed(2)} €
                </td>
                <td><span class="category-badge">${transaction.category}</span></td>
                <td>${new Date(transaction.date).toLocaleDateString('fr-FR')}</td>
                <td>
                    <i class="bi bi-trash delete-btn" data-id="${transaction.id}" title="Supprimer"></i>
                </td>
            `;
            
            // Ajout de l'événement de suppression
            row.querySelector('.delete-btn').addEventListener('click', (e) => {
                this.promptDelete(transaction.id);
            });
            
            this.transactionsList.appendChild(row);
        });
    }
    
    // Demande de confirmation avant suppression
    promptDelete(id) {
        this.currentDeleteId = id;
        this.deleteModal.show();
    }
    
    // Confirmation de la suppression
    confirmDelete() {
        if (!this.currentDeleteId) return;
        
        this.transactions = this.transactions.filter(t => t.id !== this.currentDeleteId);
        this.saveTransactions();
        this.updateUI();
        this.deleteModal.hide();
        this.currentDeleteId = null;
    }
    
    // Calcul des totaux
    calculateTotals() {
        const amounts = this.transactions.map(t => t.amount);
        const total = amounts.reduce((acc, item) => acc + item, 0).toFixed(2);
        const income = amounts.filter(item => item > 0).reduce((acc, item) => acc + item, 0).toFixed(2);
        const expense = (amounts.filter(item => item < 0).reduce((acc, item) => acc + item, 0) * -1).toFixed(2);
        
        return { total, income, expense };
    }
    
    // Mise à jour du graphique
    updateChart() {
        const categories = {};
        
        // Calcul des dépenses par catégorie
        this.transactions
            .filter(t => t.amount < 0) // Uniquement les dépenses
            .forEach(t => {
                categories[t.category] = (categories[t.category] || 0) + Math.abs(t.amount);
            });
        
        // Tri des catégories par montant décroissant
        const sortedCategories = Object.entries(categories)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8); // On garde les 8 plus grosses dépenses
        
        // Mise à jour des données du graphique
        this.chart.data.labels = sortedCategories.map(([category]) => category);
        this.chart.data.datasets[0].data = sortedCategories.map(([_, amount]) => amount);
        this.chart.update();
    }
    
    // Sauvegarde des transactions dans le localStorage
    saveTransactions() {
        localStorage.setItem('transactions', JSON.stringify(this.transactions));
    }
    
    // Mise à jour complète de l'interface utilisateur
    updateUI() {
        const { total, income, expense } = this.calculateTotals();
        
        this.totalIncomeEl.textContent = `${income} €`;
        this.totalExpenseEl.textContent = `${expense} €`;
        this.balanceEl.textContent = `${total} €`;
        
        // Mise à jour de la couleur du solde
        this.balanceEl.className = `display-6 ${total > 0 ? 'positive' : total < 0 ? 'negative' : ''}`;
        
        this.displayTransactions();
        this.updateChart();
    }
}

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
    // Ajout des icônes Bootstrap Icons
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css';
    document.head.appendChild(link);
    
    // Création de l'instance de l'application
    window.budgetApp = new BudgetApp();
});
