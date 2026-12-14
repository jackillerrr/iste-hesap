const { packager } = require('@electron/packager');
(async()=>{
  const out=await packager({dir:'.',out:'dist',overwrite:true,platform:process.argv[2]||'darwin',arch:process.argv[3]||'arm64',
    name:'Iste Hesap',executableName:'Iste Hesap',appBundleId:'com.ladivu.istehesap',appCategoryType:'public.app-category.finance',
    icon:'build/icon',appVersion:'1.2.0',buildVersion:'3',appCopyright:'Ladivu',
    extendInfo:{CFBundleDisplayName:'İşte Hesap',CFBundleName:'İşte Hesap',LSApplicationCategoryType:'public.app-category.finance',CFBundleDevelopmentRegion:'tr'},
    win32metadata:{CompanyName:'Ladivu',FileDescription:'İşte Hesap',ProductName:'İşte Hesap'},
    prune:true,asar:true,ignore:[/^\/build($|\/)/,/^\/dist($|\/)/,/^\/pack\.js$/,/^\/node_modules($|\/)/]});
  console.log(out);
})().catch(e=>{console.error(e);process.exit(1)});
