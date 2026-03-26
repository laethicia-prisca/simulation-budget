// État de l'application
const state = {
    revenues: [],
    expenses: []
};

// Éléments du DOM
const elements = {
    revenueList: document.getElementById('revenue-list'),
    expenseList: document.getElementById('expense-list'),
    addRevenueBtn: document.getElementById('add-revenue'),
    addExpenseBtn: document.getElementById('add-expense'),
    totalRevenueEl: document.getElementById('total-revenue'),
    totalExpenseEl: document.getElementById('total-expense'),
    balanceEl: document.getElementById('balance'),
    chartEl: document.getElementById('chart')
};

// Initialisation du graphique
let expenseChart = null;

// Formater les nombres en Ariary
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-MG', {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount) + ' Ar';
};

// Ajouter un nouveau champ de revenu
const addRevenueField = (revenue = { name: '', amount: 0 }) => {
    const revenueItem = document.createElement('div');
    revenueItem.className = 'revenue-item flex items-center gap-3';
    revenueItem.style.animation = 'none';
    revenueItem.innerHTML = `
        <input type="text" 
               placeholder="Source de revenu" 
               class="revenue-name flex-1 p-2 border rounded-lg" 
               value="${revenue.name}">
        <input type="number" 
               placeholder="Montant (Ar)" 
               class="revenue-amount w-32 p-2 border rounded-lg" 
               value="${revenue.amount}">
        <button class="remove-revenue text-red-500 hover:text-red-700">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Forcer le reflow pour activer l'animation
    void revenueItem.offsetWidth;
    revenueItem.style.animation = 'slideIn 0.3s ease-out forwards';
    
    elements.revenueList.appendChild(revenueItem);
    
    // Ajouter les écouteurs d'événements
    const nameInput = revenueItem.querySelector('.revenue-name');
    const amountInput = revenueItem.querySelector('.revenue-amount');
    const removeBtn = revenueItem.querySelector('.remove-revenue');
    
    const updateRevenue = () => {
        const index = Array.from(elements.revenueList.children).indexOf(revenueItem);
        if (index !== -1) {
            state.revenues[index] = {
                name: nameInput.value,
                amount: parseFloat(amountInput.value) || 0
            };
            updateSummary();
        }
    };
    
    nameInput.addEventListener('input', updateRevenue);
    amountInput.addEventListener('input', updateRevenue);
    
    removeBtn.addEventListener('click', () => {
        const index = Array.from(elements.revenueList.children).indexOf(revenueItem);
        if (index !== -1) {
            state.revenues.splice(index, 1);
            elements.revenueList.removeChild(revenueItem);
            updateSummary();
        }
    });
    
    return revenueItem;
};

// Ajouter un nouveau champ de dépense
const addExpenseField = (expense = { name: '', amount: 0 }) => {
    const expenseItem = document.createElement('div');
    expenseItem.className = 'expense-item flex items-center gap-3';
    expenseItem.style.animation = 'none';
    expenseItem.innerHTML = `
        <input type="text" 
               placeholder="Dépense" 
               class="expense-name flex-1 p-2 border rounded-lg" 
               value="${expense.name}">
        <input type="number" 
               placeholder="Montant (Ar)" 
               class="expense-amount w-32 p-2 border rounded-lg" 
               value="${expense.amount}">
        <button class="remove-expense text-red-500 hover:text-red-700">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Forcer le reflow pour activer l'animation
    void expenseItem.offsetWidth;
    expenseItem.style.animation = 'slideIn 0.3s ease-out forwards';
    
    elements.expenseList.appendChild(expenseItem);
    
    // Ajouter les écouteurs d'événements
    const nameInput = expenseItem.querySelector('.expense-name');
    const amountInput = expenseItem.querySelector('.expense-amount');
    const removeBtn = expenseItem.querySelector('.remove-expense');
    
    const updateExpense = () => {
        const index = Array.from(elements.expenseList.children).indexOf(expenseItem);
        if (index !== -1) {
            state.expenses[index] = {
                name: nameInput.value,
                amount: parseFloat(amountInput.value) || 0
            };
            updateSummary();
        }
    };
    
    nameInput.addEventListener('input', updateExpense);
    amountInput.addEventListener('input', updateExpense);
    
    removeBtn.addEventListener('click', () => {
        const index = Array.from(elements.expenseList.children).indexOf(expenseItem);
        if (index !== -1) {
            state.expenses.splice(index, 1);
            elements.expenseList.removeChild(expenseItem);
            updateSummary();
        }
    });
    
    return expenseItem;
};

// Mettre à jour le résumé et le graphique
const updateSummary = () => {
    // Calculer les totaux
    const totalRevenue = state.revenues.reduce((sum, rev) => sum + (parseFloat(rev.amount) || 0), 0);
    const totalExpense = state.expenses.reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);
    const balance = totalRevenue - totalExpense;
    
    // Mettre à jour l'interface utilisateur
    elements.totalRevenueEl.textContent = formatCurrency(totalRevenue);
    elements.totalExpenseEl.textContent = formatCurrency(totalExpense);
    
    // Mettre à jour le solde avec la classe appropriée
    elements.balanceEl.textContent = formatCurrency(Math.abs(balance));
    if (balance >= 0) {
        elements.balanceEl.className = 'text-green-600 font-bold text-xl';
    } else {
        elements.balanceEl.className = 'text-red-600 font-bold text-xl';
    }
    
    // Mettre à jour le graphique
    updateChart();
    
    // Sauvegarder l'état dans le stockage local
    saveState();
};

// Mettre à jour le graphique des dépenses
const updateChart = () => {
    // Filtrer les dépenses avec un montant > 0
    const validExpenses = state.expenses.filter(exp => exp.name && exp.amount > 0);
    
    if (validExpenses.length === 0) {
        // Afficher un message si aucune dépense
        elements.chartEl.innerHTML = '<p class="text-gray-400">Ajoutez des dépenses pour voir le graphique</p>';
        if (expenseChart) {
            expenseChart.destroy();
            expenseChart = null;
        }
        return;
    }
    
    // Préparer les données pour le graphique
    const labels = validExpenses.map(exp => exp.name);
    const amounts = validExpenses.map(exp => exp.amount);
    
    // Couleurs pour le graphique
    const backgroundColors = [
        'rgba(99, 102, 241, 0.7)',  // indigo-500
        'rgba(139, 92, 246, 0.7)',  // violet-500
        'rgba(236, 72, 153, 0.7)',  // pink-500
        'rgba(14, 165, 233, 0.7)',  // sky-500
        'rgba(34, 197, 94, 0.7)',   // green-500
        'rgba(249, 115, 22, 0.7)',  // orange-500
        'rgba(236, 72, 72, 0.7)',   // red-500
        'rgba(245, 158, 11, 0.7)',  // yellow-500
    ];
    
    // Créer ou mettre à jour le graphique
    const ctx = document.createElement('canvas');
    elements.chartEl.innerHTML = '';
    elements.chartEl.appendChild(ctx);
    
    if (expenseChart) {
        expenseChart.destroy();
    }
    
    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: amounts,
                backgroundColor: backgroundColors.slice(0, amounts.length),
                borderWidth: 0,
                borderRadius: 4,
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
                        usePointStyle: true,
                        pointStyle: 'circle',
                        boxWidth: 8,
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${formatCurrency(value)} (${percentage}%)`;
                        }
                    }
                }
            },
            cutout: '65%',
            animation: {
                animateScale: true,
                animateRotate: true
            }
        }
    });
};

// Sauvegarder l'état dans le stockage local
const saveState = () => {
    localStorage.setItem('budgetState', JSON.stringify({
        revenues: state.revenues,
        expenses: state.expenses
    }));};

// Charger l'état depuis le stockage local
const loadState = () => {
    const savedState = localStorage.getItem('budgetState');
    if (savedState) {
        try {
            const parsed = JSON.parse(savedState);
            state.revenues = parsed.revenues || [];
            state.expenses = parsed.expenses || [];
            
            // Recréer les champs de formulaire
            elements.revenueList.innerHTML = '';
            elements.expenseList.innerHTML = '';
            
            state.revenues.forEach(revenue => addRevenueField(revenue));
            state.expenses.forEach(expense => addExpenseField(expense));
            
            // Mettre à jour le résumé
            updateSummary();
        } catch (e) {
            console.error('Erreur lors du chargement de l\'état:', e);
        }
    }
};

// Initialisation de l'application
const init = () => {
    // Ajouter un premier champ de revenu et de dépense
    if (state.revenues.length === 0) {
        addRevenueField();
    }
    
    if (state.expenses.length === 0) {
        addExpenseField();
    }
    
    // Écouteurs d'événements pour les boutons d'ajout
    elements.addRevenueBtn.addEventListener('click', () => {
        const newRevenue = { name: '', amount: 0 };
        state.revenues.push(newRevenue);
        addRevenueField(newRevenue);
    });
    
    elements.addExpenseBtn.addEventListener('click', () => {
        const newExpense = { name: '', amount: 0 };
        state.expenses.push(newExpense);
        addExpenseField(newExpense);
    });
    
    // Charger l'état sauvegardé
    loadState();
    
    // Mettre à jour le résumé initial
    updateSummary();
};

// Démarrer l'application lorsque le DOM est chargé
document.addEventListener('DOMContentLoaded', init);
