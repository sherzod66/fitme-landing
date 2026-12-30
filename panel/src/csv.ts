/** Таблица для Excel: точка с запятой и метка кодировки, чтобы буквы открылись верно */
export const saveCsv = (name: string, rows: (string | number)[][]) => {
	const cell = (value: string | number) => {
		// Текст, похожий на формулу, Excel не должен выполнить
		const text = String(value).replace(/^([=+\-@\t\r])/, "'$1")
		return `"${text.replace(/"/g, '""')}"`
	}
	const text = rows.map(row => row.map(cell).join(';')).join('\r\n')
	const link = document.createElement('a')
	link.href = URL.createObjectURL(new Blob([`\ufeff${text}`], { type: 'text/csv;charset=utf-8' }))
	link.download = `${name}.csv`
	link.click()
	URL.revokeObjectURL(link.href)
}

/** Строки таблицы, сохранённой в Excel, Numbers или Google Таблицах */
export const readCsv = async (file: File) => {
	let text: string
	try {
		text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
	} catch {
		throw new Error('Буквы не читаются. Сохраните таблицу в формате «CSV UTF-8» и загрузите снова.')
	}
	// Разделитель зависит от настроек компьютера: берём тот, что стоит после первой ячейки
	const separator = /^(?:"[^"]*"|[^",;\t\r\n]*)([,;\t])/.exec(text)?.[1] ?? ';'
	const rows: string[][] = []
	let row: string[] = []
	let cell = ''
	let isQuoted = false
	const endCell = () => {
		row.push(cell.replace(/^'(?=[=+\-@\t\r])/, '').trim())
		cell = ''
	}
	const endRow = () => {
		endCell()
		if (row.some(Boolean)) rows.push(row)
		row = []
	}
	for (let i = 0; i < text.length; i++) {
		const char = text[i]
		if (isQuoted) {
			if (char !== '"') cell += char
			else if (text[i + 1] === '"') cell += text[++i]
			else isQuoted = false
		} else if (char === '"' && !cell) isQuoted = true
		else if (char === separator) endCell()
		else if (char === '\n') endRow()
		else if (char !== '\r') cell += char
	}
	endRow()
	return rows
}
