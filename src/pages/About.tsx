import { Txt, useI18n } from '../i18n';
const MIT = `Copyright (c) 2003-2013, Pete Sanderson and Kenneth Vollmar
Copyright (c) Specy (@specy/mips)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
export function About() {
  const { t } = useI18n();
  return <div className="wrap prose"><h1>{t('about.title')}</h1><p className="what"><Txt k="about.what" terms={false} /></p><p><Txt k="about.store" terms={false} /></p><p><Txt k="about.based" terms={false} /></p><p><Txt k="about.mars" terms={false} /></p><h2>{t('about.lic')}</h2><pre className="lic">{MIT}</pre></div>;
}
